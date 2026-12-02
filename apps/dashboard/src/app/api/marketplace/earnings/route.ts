import { NextResponse } from "next/server";
import { getOwnerEarnings, getMarketplaceGates } from "@/lib/marketplace";

export const runtime = "nodejs";

/** Earnings dashboard data — empty/gated; never invent balances. */
export async function GET() {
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
