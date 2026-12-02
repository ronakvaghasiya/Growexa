import { NextResponse } from "next/server";
import { discoverMediaPages, getRegionalMediaGates } from "@/lib/regional-media";

export const runtime = "nodejs";

/**
 * Paginated regional media directory — fail-closed when regionalMediaLive is off.
 * Never returns fabricated listings or reach.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const regionIds = url.searchParams.getAll("regionId");
  const result = discoverMediaPages({
    filters: {
      category: url.searchParams.get("category") ?? undefined,
      regionId: regionIds[0],
      regionIds: regionIds.length > 1 ? regionIds : undefined,
      platform: url.searchParams.get("platform") ?? undefined,
      q: url.searchParams.get("q") ?? undefined,
      page: url.searchParams.get("page") ? Number(url.searchParams.get("page")) : 1,
      pageSize: url.searchParams.get("pageSize")
        ? Number(url.searchParams.get("pageSize"))
        : 20,
    },
    // Live DB wiring deferred until regionalMediaLive + Supabase keys — empty store
    pages: [],
  });

  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  const gates = getRegionalMediaGates();
  return NextResponse.json({
    ...result,
    gates: {
      regionalMediaLive: gates.regionalMediaLiveFlag,
      reasons: gates.reasons,
    },
  });
}
