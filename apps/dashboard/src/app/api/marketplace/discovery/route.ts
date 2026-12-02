import { NextResponse } from "next/server";
import { discoverCreators, getMarketplaceGates } from "@/lib/marketplace";

export const runtime = "nodejs";

/**
 * Paginated creator discovery — fail-closed when marketplaceLive is off.
 * Never returns fabricated listings or follower counts.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const result = discoverCreators({
    filters: {
      categoryId: url.searchParams.get("categoryId") ?? undefined,
      region: url.searchParams.get("region") ?? undefined,
      language: url.searchParams.get("language") ?? undefined,
      platform: url.searchParams.get("platform") ?? undefined,
      verifiedMetricKey: url.searchParams.get("verifiedMetricKey") ?? undefined,
      verifiedMetricMin: url.searchParams.get("verifiedMetricMin")
        ? Number(url.searchParams.get("verifiedMetricMin"))
        : undefined,
      verifiedMetricMax: url.searchParams.get("verifiedMetricMax")
        ? Number(url.searchParams.get("verifiedMetricMax"))
        : undefined,
      page: url.searchParams.get("page") ? Number(url.searchParams.get("page")) : 1,
      pageSize: url.searchParams.get("pageSize")
        ? Number(url.searchParams.get("pageSize"))
        : 20,
      q: url.searchParams.get("q") ?? undefined,
    },
    // Live DB wiring deferred until marketplaceLive + Supabase keys — empty store
    profiles: [],
  });

  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  const gates = getMarketplaceGates();
  return NextResponse.json({
    ...result,
    gates: {
      marketplaceLive: gates.marketplaceLiveFlag,
      reasons: gates.reasons,
    },
  });
}
