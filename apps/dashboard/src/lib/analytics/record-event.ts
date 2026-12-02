import { randomUUID } from "node:crypto";
import {
  ANALYTICS_EVENT_SCHEMA_VERSION,
  ingestAnalyticsEvent,
  type AnalyticsEventName,
} from "@growexa/analytics";
import { isFeatureEnabled } from "../feature-flags";
import { createDashboardSupabase, dashboardSupabaseReady } from "../supabase";

type RecordProps = Record<string, string | number | boolean | null>;

/**
 * Best-effort product analytics persist — never throws into UX paths.
 * Requires org membership (schema organization_id NOT NULL).
 */
export async function recordProductAnalyticsEvent(input: {
  organizationId: string;
  name: AnalyticsEventName;
  actorUserId?: string | null;
  properties?: RecordProps;
}): Promise<{ ok: boolean; skipped?: string }> {
  if (!isFeatureEnabled("analyticsLive")) return { ok: false, skipped: "analytics_gated" };
  if (!dashboardSupabaseReady()) return { ok: false, skipped: "supabase_unconfigured" };

  try {
    const supabase = await createDashboardSupabase();
    const occurredAt = new Date().toISOString();
    const raw = {
      schemaVersion: ANALYTICS_EVENT_SCHEMA_VERSION,
      eventId: randomUUID(),
      organizationId: input.organizationId,
      name: input.name,
      occurredAt,
      actorUserId: input.actorUserId ?? null,
      properties: input.properties ?? {},
    };
    const result = ingestAnalyticsEvent(raw, {
      authorizedOrganizationId: input.organizationId,
      knownEventIds: new Set(),
    });
    if (!result.ok) return { ok: false, skipped: result.error };

    const { error } = await supabase.from("analytics_events").insert({
      event_id: result.event.eventId,
      organization_id: result.event.organizationId,
      schema_version: result.event.schemaVersion,
      name: result.event.name,
      occurred_at: result.event.occurredAt,
      ingested_at: result.event.ingestedAt,
      retention_until: result.event.retentionUntil,
      actor_user_id: result.event.actorUserId ?? null,
      session_hash: result.event.sessionHash ?? null,
      properties: result.event.properties,
    });
    if (error && error.code !== "23505") return { ok: false, skipped: "persist_failed" };
    return { ok: true };
  } catch {
    return { ok: false, skipped: "unexpected" };
  }
}
