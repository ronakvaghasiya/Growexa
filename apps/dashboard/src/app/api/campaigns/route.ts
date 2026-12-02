import { NextResponse } from "next/server";
import { getCampaignGates, listCampaigns, prepareWizardDraft } from "@/lib/campaigns";

export const runtime = "nodejs";

/**
 * Campaign list / draft create — fail-closed when campaignsLive is off.
 * Never returns fabricated campaigns, metrics, or GMV.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const organizationId =
    url.searchParams.get("organizationId") ?? "00000000-0000-4000-8000-000000000000";
  const result = listCampaigns({
    organizationId,
    page: url.searchParams.get("page") ? Number(url.searchParams.get("page")) : 1,
    pageSize: url.searchParams.get("pageSize")
      ? Number(url.searchParams.get("pageSize"))
      : 20,
    campaigns: [],
  });

  const gates = getCampaignGates();
  return NextResponse.json({
    ...result,
    gates: {
      campaignsLive: gates.campaignsLiveFlag,
      reasons: gates.reasons,
    },
  });
}

export async function POST(request: Request) {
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

  return NextResponse.json({ ok: true, value: prepared.value, nextStep: prepared.nextStep });
}
