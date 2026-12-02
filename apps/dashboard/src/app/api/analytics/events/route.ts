import { NextResponse } from "next/server";
import { ingestAnalyticsEvent } from "@growexa/analytics";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { createDashboardSupabase, dashboardSupabaseReady } from "@/lib/supabase";

export const runtime = "nodejs";

/** Ingest product analytics events — validates tenant + PII strip; persist when Supabase live. */
export async function POST(request: Request) {
  if (!isFeatureEnabled("analyticsLive")) {
    return NextResponse.json({ error: "analytics_gated" }, { status: 503 });
  }

  if (!dashboardSupabaseReady()) {
    return NextResponse.json({ error: "supabase_unconfigured" }, { status: 503 });
  }

  const supabase = await createDashboardSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const organizationId =
    body &&
    typeof body === "object" &&
    "organizationId" in body &&
    typeof (body as { organizationId: unknown }).organizationId === "string"
      ? (body as { organizationId: string }).organizationId
      : null;

  if (!organizationId) {
    return NextResponse.json({ error: "organization_id_required" }, { status: 400 });
  }

  const { data: membership } = await supabase
    .from("organization_memberships")
    .select("organization_id")
    .eq("user_id", user.id)
    .eq("organization_id", organizationId)
    .eq("status", "active")
    .maybeSingle();

  if (!membership) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const result = ingestAnalyticsEvent(body, {
    authorizedOrganizationId: organizationId,
    knownEventIds: new Set(),
  });

  if (!result.ok) {
    const status = result.error === "tenant_mismatch" ? 403 : 400;
    return NextResponse.json({ error: result.error, details: result.details }, { status });
  }

  const { error: insertError } = await supabase.from("analytics_events").insert({
    event_id: result.event.eventId,
    organization_id: result.event.organizationId,
    schema_version: result.event.schemaVersion,
    name: result.event.name,
    occurred_at: result.event.occurredAt,
    ingested_at: result.event.ingestedAt,
    retention_until: result.event.retentionUntil,
    actor_user_id: result.event.actorUserId ?? user.id,
    session_hash: result.event.sessionHash ?? null,
    properties: result.event.properties,
  });

  if (insertError) {
    if (insertError.code === "23505") {
      return NextResponse.json({ ok: true, deduped: true, persisted: true });
    }
    return NextResponse.json({ error: "persist_failed" }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    deduped: result.deduped,
    persisted: true,
    eventId: result.event.eventId,
  });
}
