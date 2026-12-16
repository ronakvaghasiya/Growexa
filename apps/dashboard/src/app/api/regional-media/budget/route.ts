import { NextResponse } from "next/server";
import { can } from "@growexa/auth";
import { getRegionalMediaGates, prepareBudgetQuote } from "@/lib/regional-media";
import { buildPrincipal } from "@/lib/nav";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const runtime = "nodejs";

/** Budget calculator — auth required; server recomputes minor units; fail-closed when gated. */
export async function POST(request: Request) {
  const workspace = await requireDashboardWorkspace("/app/brand/regional-media/budget");
  const gates = getRegionalMediaGates();
  if (!gates.regionalMediaLiveFlag && !gates.localCatalogWritesFlag) {
    return NextResponse.json(
      { error: "regional_media_gated", reasons: gates.reasons },
      { status: 503 },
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

  const payload = (body ?? {}) as Record<string, unknown>;
  const rawLines = Array.isArray(payload.lines) ? payload.lines : [];
  const lines = rawLines.map((line) => {
    const row = (line ?? {}) as Record<string, unknown>;
    return {
      pageId: typeof row.pageId === "string" ? row.pageId : "",
      unitPriceMinor: typeof row.unitPriceMinor === "number" ? row.unitPriceMinor : 0,
      unavailable: Boolean(row.unavailable),
    };
  });

  const prepared = prepareBudgetQuote({
    lines,
    platformFeeBps:
      typeof payload.platformFeeBps === "number" ? payload.platformFeeBps : undefined,
  });

  if (!prepared.ok) {
    return NextResponse.json({ error: prepared.error }, { status: 400 });
  }

  return NextResponse.json({ ok: true, quote: prepared.quote });
}
