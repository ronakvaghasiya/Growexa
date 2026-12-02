import { NextResponse } from "next/server";
import { prepareBudget } from "@/lib/campaigns";

export const runtime = "nodejs";

/** Server-authoritative budget reconcile — fail-closed when campaigns gated. */
export async function POST(request: Request) {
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
  });
}
