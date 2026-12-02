import { NextResponse } from "next/server";
import { pdfForSnapshot, previewWeeklyReport } from "@/lib/analytics/service";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { createDashboardSupabase, dashboardSupabaseReady } from "@/lib/supabase";

export const runtime = "nodejs";

/** Secure download of authorized weekly report snapshot as PDF. */
export async function GET(request: Request) {
  if (!isFeatureEnabled("analyticsLive")) {
    return NextResponse.json({ error: "analytics_gated" }, { status: 503 });
  }

  if (!dashboardSupabaseReady()) {
    return NextResponse.json({ error: "supabase_unconfigured" }, { status: 503 });
  }

  const supabase = await createDashboardSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const organizationId = url.searchParams.get("organizationId");
  if (!organizationId) {
    return NextResponse.json({ error: "organization_id_required" }, { status: 400 });
  }

  const { data: membership } = await supabase
    .from("organization_memberships")
    .select("organization_id, role")
    .eq("user_id", user.id)
    .eq("organization_id", organizationId)
    .eq("status", "active")
    .maybeSingle();

  if (!membership || !["owner", "admin"].includes(membership.role)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const timezone = url.searchParams.get("timezone") || "Asia/Kolkata";
  const snapshot = previewWeeklyReport(organizationId, timezone);
  if (!snapshot) {
    return NextResponse.json({ error: "no_snapshot" }, { status: 404 });
  }

  const pdf = pdfForSnapshot(snapshot, organizationId);
  const bytes = Buffer.from(pdf.bodyBase64, "base64");
  return new NextResponse(bytes, {
    status: 200,
    headers: {
      "Content-Type": pdf.contentType,
      "Content-Disposition": `attachment; filename="${pdf.filename}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
