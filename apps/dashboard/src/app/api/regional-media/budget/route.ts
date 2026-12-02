import { NextResponse } from "next/server";
import { getRegionalMediaGates, prepareBudgetQuote } from "@/lib/regional-media";

export const runtime = "nodejs";

/** Budget calculator — server recomputes minor units; fail-closed when gated. */
export async function POST(request: Request) {
  const gates = getRegionalMediaGates();
  if (!gates.regionalMediaLiveFlag) {
    return NextResponse.json(
      { error: "regional_media_gated", reasons: gates.reasons },
      { status: 503 },
    );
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
