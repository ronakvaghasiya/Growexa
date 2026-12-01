import { createDashboardSupabase, dashboardSupabaseReady } from "./supabase";

export type LeadStatusCounts = {
  available: boolean;
  total: number;
  byStatus: Partial<Record<string, number>>;
};

/** Tenant-scoped lead counts — empty/unavailable when query fails; never mock metrics. */
export async function getLeadStatusCounts(organizationId: string): Promise<LeadStatusCounts> {
  if (!dashboardSupabaseReady()) {
    return { available: false, total: 0, byStatus: {} };
  }

  try {
    const supabase = await createDashboardSupabase();
    const { data, error } = await supabase
      .from("leads")
      .select("status")
      .eq("organization_id", organizationId);

    if (error || !data) {
      return { available: false, total: 0, byStatus: {} };
    }

    const byStatus: Record<string, number> = {};
    for (const row of data) {
      const status = String(row.status ?? "unknown");
      byStatus[status] = (byStatus[status] ?? 0) + 1;
    }

    return {
      available: true,
      total: data.length,
      byStatus,
    };
  } catch {
    return { available: false, total: 0, byStatus: {} };
  }
}
