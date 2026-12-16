import { NextResponse } from "next/server";
import { getOwnerEarnings, getMarketplaceGates } from "@/lib/marketplace";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const runtime = "nodejs";

/** Earnings dashboard data — auth required; empty/gated; never invent balances. */
export async function GET() {
  await requireDashboardWorkspace("/app/creator/earnings");
  const snapshot = getOwnerEarnings();
  const gates = getMarketplaceGates();
  return NextResponse.json({
    ...snapshot,
    gates: {
      settlementLive: gates.settlementLiveAllowed,
      reasons: gates.reasons,
    },
  });
}
