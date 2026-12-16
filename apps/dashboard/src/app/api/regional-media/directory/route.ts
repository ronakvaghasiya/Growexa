import { NextResponse } from "next/server";
import { getRegionalMediaGates } from "@/lib/regional-media";
import { fetchDirectoryPages } from "@/lib/regional-media/repo";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const runtime = "nodejs";

/**
 * Paginated regional media directory from regional_media_pages.
 * Auth required — never returns fabricated listings or reach.
 */
export async function GET(request: Request) {
  await requireDashboardWorkspace("/app/brand/regional-media");
  const url = new URL(request.url);
  const regionIds = url.searchParams.getAll("regionId");
  const result = await fetchDirectoryPages({
    category: url.searchParams.get("category") ?? undefined,
    regionId: regionIds[0],
    regionIds: regionIds.length > 1 ? regionIds : undefined,
    platform: url.searchParams.get("platform") ?? undefined,
    q: url.searchParams.get("q") ?? undefined,
    page: url.searchParams.get("page") ? Number(url.searchParams.get("page")) : 1,
    pageSize: url.searchParams.get("pageSize")
      ? Number(url.searchParams.get("pageSize"))
      : 20,
  });

  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  const gates = getRegionalMediaGates();
  return NextResponse.json({
    ...result,
    gates: {
      regionalMediaLive: gates.regionalMediaLiveFlag,
      importAllowed: gates.importAllowed,
      reasons: gates.reasons,
    },
  });
}
