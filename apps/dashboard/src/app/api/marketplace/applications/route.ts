import { NextResponse } from "next/server";
import { can } from "@growexa/auth";
import { getMarketplaceGates, prepareApplication } from "@/lib/marketplace";
import {
  fetchOwnerApplications,
  fetchOwnerProfile,
  insertApplication,
} from "@/lib/marketplace/repo";
import { createDashboardSupabase, dashboardSupabaseReady } from "@/lib/supabase";
import { buildPrincipal } from "@/lib/nav";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const runtime = "nodejs";

export async function GET() {
  const workspace = await requireDashboardWorkspace("/app/creator/collabs");
  const gates = getMarketplaceGates();
  if (!gates.applicationsAllowed && !gates.directoryReadAllowed) {
    return NextResponse.json({ error: "marketplace_gated", reasons: gates.reasons }, { status: 503 });
  }
  const applications = await fetchOwnerApplications(workspace.active.organizationId);
  return NextResponse.json({
    applications,
    gates: {
      applicationsAllowed: gates.applicationsAllowed,
      localApplicationsAllowed: gates.localApplicationsAllowed,
      commercialLive: gates.marketplaceLiveFlag,
    },
  });
}

export async function POST(request: Request) {
  const workspace = await requireDashboardWorkspace("/app/creator/collabs");
  const gates = getMarketplaceGates();
  if (!gates.applicationsAllowed) {
    return NextResponse.json({ error: "marketplace_gated", reasons: gates.reasons }, { status: 503 });
  }
  const principal = buildPrincipal({
    orgRole: workspace.active.role,
    selfServeRole: workspace.active.organization.orgType,
    emailVerified: workspace.emailVerified,
  });
  if (!can(principal, "org:manage")) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const profile = await fetchOwnerProfile(workspace.active.organizationId);
  if (!profile) {
    return NextResponse.json({ error: "profile_required" }, { status: 400 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const campaignId = typeof body.campaignId === "string" ? body.campaignId : "";
  let campaignExists = false;
  let published = false;
  let accepting = false;
  if (dashboardSupabaseReady() && campaignId) {
    const supabase = await createDashboardSupabase();
    const { data } = await supabase
      .from("campaigns")
      .select("id, lifecycle_status, accepting_applications")
      .eq("id", campaignId)
      .maybeSingle();
    if (data) {
      campaignExists = true;
      const row = data as {
        lifecycle_status?: string;
        accepting_applications?: boolean;
      };
      published = row.lifecycle_status === "published" || row.lifecycle_status === "active";
      accepting = Boolean(row.accepting_applications);
    }
  }

  const existing = await fetchOwnerApplications(workspace.active.organizationId);
  const prepared = prepareApplication({
    draft: {
      profileId: profile.id,
      campaignId,
      pitch: typeof body.pitch === "string" ? body.pitch : null,
      proposedPriceMinor:
        typeof body.proposedPriceMinor === "number"
          ? body.proposedPriceMinor
          : body.proposedPriceMinor != null
            ? Number(body.proposedPriceMinor)
            : null,
    },
    existing: existing.map((a) => ({ profileId: a.profileId, campaignId: a.campaignId })),
    campaign: {
      exists: campaignExists,
      published,
      acceptingApplications: accepting,
    },
    allowLocalDraft: gates.localApplicationsAllowed,
  });
  if (!prepared.ok) {
    return NextResponse.json({ error: prepared.error }, { status: 400 });
  }

  const inserted = await insertApplication({
    organizationId: workspace.active.organizationId,
    profileId: prepared.value.profileId,
    campaignId: prepared.value.campaignId,
    pitch: prepared.value.pitch,
    proposedPriceMinor: prepared.value.proposedPriceMinor,
    currency: prepared.value.currency,
  });
  if (!inserted.ok) {
    return NextResponse.json({ error: inserted.error }, { status: 500 });
  }
  return NextResponse.json({
    ok: true,
    id: inserted.id,
    commercialLive: prepared.commercialLive,
  });
}
