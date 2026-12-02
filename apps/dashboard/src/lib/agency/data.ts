import { createDashboardSupabase, dashboardSupabaseReady } from "../supabase";
import type { AgencyClientLink } from "./types";

/** Load active agency client links — empty when Supabase unavailable; never invent rows. */
export async function loadAgencyClientLinks(
  agencyOrganizationId: string,
): Promise<{ available: boolean; links: AgencyClientLink[] }> {
  if (!dashboardSupabaseReady()) {
    return { available: false, links: [] };
  }

  try {
    const supabase = await createDashboardSupabase();
    const { data, error } = await supabase
      .from("agency_client_links")
      .select(
        "id, agency_organization_id, client_organization_id, status, display_name, revoked_at",
      )
      .eq("agency_organization_id", agencyOrganizationId)
      .eq("status", "active")
      .is("revoked_at", null);

    if (error || !data) {
      return { available: false, links: [] };
    }

    return {
      available: true,
      links: data.map((row) => ({
        id: String(row.id),
        agencyOrganizationId: String(row.agency_organization_id),
        clientOrganizationId: String(row.client_organization_id),
        status: row.status === "revoked" ? "revoked" : "active",
        displayName: row.display_name ? String(row.display_name) : null,
        revokedAt: row.revoked_at ? String(row.revoked_at) : null,
      })),
    };
  } catch {
    return { available: false, links: [] };
  }
}
