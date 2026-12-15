import { NextResponse } from "next/server";
import { ADMIN_FEATURE_FLAGS } from "@/lib/feature-flags";
import { requireAdminSession } from "@/lib/session";
import { adminSupabaseReady } from "@/lib/supabase";
import { loadTaxPlanningSnapshot, resolveTaxPeriod } from "@/lib/tax-data";
import { taxPlanningToCsv } from "@/lib/tax-planning";

export async function GET(request: Request) {
  await requireAdminSession("admin:finance:read");

  if (!ADMIN_FEATURE_FLAGS.taxPlanningLive) {
    return NextResponse.json({ error: "unavailable" }, { status: 404 });
  }
  if (!adminSupabaseReady()) {
    return NextResponse.json({ error: "database_unconfigured" }, { status: 503 });
  }

  const url = new URL(request.url);
  const period = resolveTaxPeriod({
    from: url.searchParams.get("from") ?? undefined,
    to: url.searchParams.get("to") ?? undefined,
  });
  const { snapshot } = await loadTaxPlanningSnapshot(period);
  const csv = taxPlanningToCsv(snapshot);
  const filename = `growexa-tax-planning-${period.from}_${period.to}.csv`;

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
