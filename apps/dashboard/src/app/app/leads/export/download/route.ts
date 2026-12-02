import { can } from "@growexa/auth";
import { leadsToCsv } from "@/lib/crm/lead-csv";
import { isLeadStatus } from "@/lib/crm/lead-status";
import { buildPrincipal } from "@/lib/nav";
import { createDashboardSupabase, dashboardSupabaseReady } from "@/lib/supabase";
import { requireDashboardWorkspace } from "@/lib/workspace";

export async function GET(request: Request) {
  if (!dashboardSupabaseReady()) {
    return new Response("Supabase unconfigured", { status: 503 });
  }

  const workspace = await requireDashboardWorkspace("/app/leads");
  const principal = buildPrincipal({
    orgRole: workspace.active.role,
    selfServeRole: workspace.active.organization.orgType,
    emailVerified: workspace.emailVerified,
  });
  if (!can(principal, "org:manage")) {
    return new Response("Forbidden", { status: 403 });
  }

  const url = new URL(request.url);
  const status = url.searchParams.get("status") ?? undefined;
  const source = url.searchParams.get("source") ?? undefined;
  const q = url.searchParams.get("q")?.trim() || undefined;

  const supabase = await createDashboardSupabase();
  let query = supabase
    .from("leads")
    .select("full_name, email, phone, source, status, notes, next_action")
    .eq("organization_id", workspace.active.organizationId)
    .order("created_at", { ascending: false })
    .limit(5000);

  if (status && isLeadStatus(status)) query = query.eq("status", status);
  if (source) query = query.eq("source", source);
  if (q) {
    query = query.or(`full_name.ilike.%${q}%,email.ilike.%${q}%,phone.ilike.%${q}%`);
  }

  const { data, error } = await query;
  if (error) {
    return new Response("Export failed", { status: 500 });
  }

  const csv = leadsToCsv(
    (data ?? []).map((row) => ({
      full_name: row.full_name,
      email: row.email,
      phone: row.phone,
      source: row.source,
      status: String(row.status),
      notes: row.notes,
      next_action: row.next_action,
    })),
  );

  return new Response(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="leads-${workspace.active.organizationId.slice(0, 8)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
