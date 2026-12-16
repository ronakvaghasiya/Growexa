import { NextResponse } from "next/server";
import { getMarketplaceGates } from "@/lib/marketplace";
import { fetchDirectoryProfiles } from "@/lib/marketplace/repo";
import type { DiscoverySort } from "@/lib/marketplace/types";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const runtime = "nodejs";

/**
 * Paginated creator discovery from marketplace_creator_profiles.
 * Auth required — never returns fabricated listings or follower counts.
 */
export async function GET(request: Request) {
  await requireDashboardWorkspace("/app/brand/creators");
  const url = new URL(request.url);
  const sortParam = url.searchParams.get("sort");
  const result = await fetchDirectoryProfiles({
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
    sort: (sortParam as DiscoverySort | null) ?? undefined,
  });

  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  const gates = getMarketplaceGates();
  return NextResponse.json({
    ...result,
    gates: {
      marketplaceLive: gates.marketplaceLiveFlag,
      catalogWriteAllowed: gates.catalogWriteAllowed,
      reasons: gates.reasons,
    },
  });
}
