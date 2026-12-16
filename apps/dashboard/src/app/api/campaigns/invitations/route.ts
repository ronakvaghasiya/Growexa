import { NextResponse } from "next/server";
import { can } from "@growexa/auth";
import { getCampaignGates, prepareInvitation } from "@/lib/campaigns";
import {
  fetchCreatorOptIn,
  fetchOrgInvitationContext,
  insertCampaignInvitation,
} from "@/lib/campaigns/repo";
import { buildPrincipal } from "@/lib/nav";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const runtime = "nodejs";

/**
 * Creator invitations — auth + tenant-scoped; opt-in / duplicate / rate limit from DB.
 * Never trusts client-supplied creator opt-in or invite counts.
 */
export async function POST(request: Request) {
  const workspace = await requireDashboardWorkspace("/app/brand/campaigns");
  const gates = getCampaignGates();
  if (!gates.invitationsAllowed) {
    return NextResponse.json(
      { error: "campaign_invitations_gated", reasons: gates.reasons },
      { status: 403 },
    );
  }

  const principal = buildPrincipal({
    orgRole: workspace.active.role,
    selfServeRole: workspace.active.organization.orgType,
    emailVerified: workspace.emailVerified,
  });
  if (!can(principal, "org:manage")) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  if (workspace.active.organization.orgType !== "brand") {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const payload = (body ?? {}) as {
    campaignId?: string;
    creatorProfileId?: string;
    message?: string | null;
    expiresAt?: string | null;
  };

  const campaignId = typeof payload.campaignId === "string" ? payload.campaignId : "";
  const creatorProfileId =
    typeof payload.creatorProfileId === "string" ? payload.creatorProfileId : "";

  const ctx = await fetchOrgInvitationContext({
    organizationId: workspace.active.organizationId,
    campaignId,
  });
  if (!ctx.campaignOwned) {
    return NextResponse.json({ error: "campaign_not_found" }, { status: 404 });
  }

  const creator = await fetchCreatorOptIn(creatorProfileId);
  const result = prepareInvitation({
    draft: {
      campaignId,
      creatorProfileId,
      message: payload.message,
      expiresAt: payload.expiresAt,
    },
    creator,
    existing: ctx.existing,
    recentInviteCount: ctx.recentInviteCount,
  });

  if (!result.ok) {
    const status =
      result.error === "campaign_invitations_gated" || result.error === "rate_limited"
        ? 403
        : 400;
    return NextResponse.json({ error: result.error }, { status });
  }

  const persisted = await insertCampaignInvitation({
    organizationId: workspace.active.organizationId,
    invitedBy: workspace.userId,
    campaignId: result.value.campaignId,
    creatorProfileId: result.value.creatorProfileId,
    message: result.value.message,
    expiresAt: result.value.expiresAt,
  });
  if (!persisted.ok) {
    return NextResponse.json({ error: persisted.error }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    id: persisted.id,
    value: result.value,
    commercialLive: gates.campaignsLiveFlag,
  });
}
