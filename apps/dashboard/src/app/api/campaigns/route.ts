import { NextResponse } from "next/server";
import { can } from "@growexa/auth";
import { getCampaignGates, prepareWizardDraft } from "@/lib/campaigns";
import { fetchOrgCampaigns, insertCampaignDraft } from "@/lib/campaigns/repo";
import { buildPrincipal } from "@/lib/nav";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const runtime = "nodejs";

/**
 * Campaign list / draft create — schema-backed; settlements stay gated.
 */
export async function GET(request: Request) {
  const workspace = await requireDashboardWorkspace("/app/brand/campaigns");
  const url = new URL(request.url);
  const result = await fetchOrgCampaigns({
    organizationId: workspace.active.organizationId,
    page: url.searchParams.get("page") ? Number(url.searchParams.get("page")) : 1,
    pageSize: url.searchParams.get("pageSize")
      ? Number(url.searchParams.get("pageSize"))
      : 20,
  });

  const gates = getCampaignGates();
  return NextResponse.json({
    ...result,
    gates: {
      campaignsLive: gates.campaignsLiveFlag,
      managementAllowed: gates.managementAllowed,
      reasons: gates.reasons,
    },
  });
}

export async function POST(request: Request) {
  const workspace = await requireDashboardWorkspace("/app/brand/campaigns");
  const gates = getCampaignGates();
  if (!gates.managementAllowed) {
    return NextResponse.json(
      { error: "campaigns_gated", reasons: gates.reasons },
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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const draft =
    body && typeof body === "object" && "draft" in body
      ? (body as { draft: Parameters<typeof prepareWizardDraft>[0]["draft"] }).draft
      : (body as Parameters<typeof prepareWizardDraft>[0]["draft"]);

  const prepared = prepareWizardDraft({ draft: draft ?? {} });
  if (!prepared.ok) {
    const status = prepared.error === "campaigns_gated" ? 403 : 400;
    return NextResponse.json({ error: prepared.error }, { status });
  }

  const persisted = await insertCampaignDraft({
    organizationId: workspace.active.organizationId,
    createdBy: workspace.userId,
    draft: prepared.value,
  });
  if (!persisted.ok) {
    return NextResponse.json({ error: persisted.error }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    id: persisted.id,
    value: prepared.value,
    nextStep: prepared.nextStep,
    commercialLive: gates.campaignsLiveFlag,
  });
}
