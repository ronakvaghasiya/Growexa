import { NextResponse } from "next/server";
import { can } from "@growexa/auth";
import { getCampaignGates, prepareBudget } from "@/lib/campaigns";
import { buildPrincipal } from "@/lib/nav";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const runtime = "nodejs";

/** Server-authoritative budget reconcile — auth required; fail-closed when campaigns gated. */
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

  const payload = (body ?? {}) as {
    budgetTotalMinor?: number;
    allocations?: Array<{ label: string; amountMinor: number }>;
    platformFeeBps?: number;
  };

  const result = prepareBudget({
    budgetTotalMinor: payload.budgetTotalMinor ?? -1,
    allocations: payload.allocations ?? [],
    platformFeeBps: payload.platformFeeBps,
  });

  if (!result.ok) {
    const status = result.error === "campaigns_gated" ? 403 : 400;
    return NextResponse.json({ error: result.error }, { status });
  }

  return NextResponse.json({
    ok: true,
    allocatedMinor: result.allocatedMinor,
    quote: result.quote,
    organizationId: workspace.active.organizationId,
  });
}
