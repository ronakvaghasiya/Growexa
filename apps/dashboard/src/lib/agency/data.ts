import { createDashboardSupabase, dashboardSupabaseReady } from "../supabase";
import type {
  AgencyApprovalRequest,
  AgencyApprovalStatus,
  AgencyClientLink,
  AgencyClientReport,
  AgencyReportStatus,
  AgencyTask,
  AgencyTaskStatus,
  AgencyTeamInvitation,
  AgencyTeamRole,
} from "./types";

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

function parseTeamRole(value: unknown): AgencyTeamRole {
  if (value === "owner" || value === "manager" || value === "staff") return value;
  return "staff";
}

/** Load pending team invitations — empty when unavailable; never invent rows. Token hashes never returned. */
export async function loadAgencyTeamInvitations(
  agencyOrganizationId: string,
): Promise<{ available: boolean; invitations: AgencyTeamInvitation[] }> {
  if (!dashboardSupabaseReady()) {
    return { available: false, invitations: [] };
  }

  try {
    const supabase = await createDashboardSupabase();
    const { data, error } = await supabase
      .from("agency_team_invitations")
      .select(
        "id, agency_organization_id, email, team_role, status, expires_at, accepted_at",
      )
      .eq("agency_organization_id", agencyOrganizationId)
      .eq("status", "pending")
      .is("revoked_at", null)
      .is("accepted_at", null)
      .order("created_at", { ascending: false });

    if (error || !data) {
      return { available: false, invitations: [] };
    }

    return {
      available: true,
      invitations: data.map((row) => ({
        id: String(row.id),
        agencyOrganizationId: String(row.agency_organization_id),
        email: String(row.email),
        teamRole: parseTeamRole(row.team_role),
        status: "pending",
        expiresAt: String(row.expires_at),
        acceptedAt: row.accepted_at ? String(row.accepted_at) : null,
      })),
    };
  } catch {
    return { available: false, invitations: [] };
  }
}

function parseApprovalStatus(value: unknown): AgencyApprovalStatus {
  if (
    value === "pending" ||
    value === "approved" ||
    value === "rejected" ||
    value === "superseded" ||
    value === "canceled"
  ) {
    return value;
  }
  return "pending";
}

function parseTaskStatus(value: unknown): AgencyTaskStatus {
  if (
    value === "todo" ||
    value === "in_progress" ||
    value === "blocked" ||
    value === "done" ||
    value === "canceled"
  ) {
    return value;
  }
  return "todo";
}

/** Load tasks for an agency — empty when unavailable; never invent rows. */
export async function loadAgencyTasks(
  agencyOrganizationId: string,
): Promise<{ available: boolean; tasks: AgencyTask[] }> {
  if (!dashboardSupabaseReady()) {
    return { available: false, tasks: [] };
  }

  try {
    const supabase = await createDashboardSupabase();
    const { data, error } = await supabase
      .from("agency_tasks")
      .select(
        "id, agency_organization_id, client_organization_id, title, description, status, assignee_user_id, due_at",
      )
      .eq("agency_organization_id", agencyOrganizationId)
      .order("created_at", { ascending: false });

    if (error || !data) {
      return { available: false, tasks: [] };
    }

    const clientIds = [
      ...new Set(data.map((row) => String(row.client_organization_id))),
    ];
    const displayNames = new Map<string, string | null>();
    if (clientIds.length > 0) {
      const { data: links } = await supabase
        .from("agency_client_links")
        .select("client_organization_id, display_name")
        .eq("agency_organization_id", agencyOrganizationId)
        .in("client_organization_id", clientIds);
      for (const link of links ?? []) {
        displayNames.set(
          String(link.client_organization_id),
          link.display_name ? String(link.display_name) : null,
        );
      }
    }

    return {
      available: true,
      tasks: data.map((row) => {
        const clientOrganizationId = String(row.client_organization_id);
        return {
          id: String(row.id),
          agencyOrganizationId: String(row.agency_organization_id),
          clientOrganizationId,
          title: String(row.title),
          description: row.description ? String(row.description) : null,
          status: parseTaskStatus(row.status),
          assigneeUserId: row.assignee_user_id ? String(row.assignee_user_id) : null,
          dueAt: row.due_at ? String(row.due_at) : null,
          clientDisplayName: displayNames.get(clientOrganizationId) ?? null,
        };
      }),
    };
  } catch {
    return { available: false, tasks: [] };
  }
}

/** Load approval requests for an agency — empty when unavailable; never invent rows. */
export async function loadAgencyApprovals(
  agencyOrganizationId: string,
): Promise<{ available: boolean; approvals: AgencyApprovalRequest[] }> {
  if (!dashboardSupabaseReady()) {
    return { available: false, approvals: [] };
  }

  try {
    const supabase = await createDashboardSupabase();
    const { data, error } = await supabase
      .from("agency_approval_requests")
      .select(
        "id, agency_organization_id, client_organization_id, title, asset_ref, version, status, reviewer_user_id",
      )
      .eq("agency_organization_id", agencyOrganizationId)
      .order("created_at", { ascending: false });

    if (error || !data) {
      return { available: false, approvals: [] };
    }

    const clientIds = [
      ...new Set(data.map((row) => String(row.client_organization_id))),
    ];
    const displayNames = new Map<string, string | null>();
    if (clientIds.length > 0) {
      const { data: links } = await supabase
        .from("agency_client_links")
        .select("client_organization_id, display_name")
        .eq("agency_organization_id", agencyOrganizationId)
        .in("client_organization_id", clientIds);
      for (const link of links ?? []) {
        displayNames.set(
          String(link.client_organization_id),
          link.display_name ? String(link.display_name) : null,
        );
      }
    }

    return {
      available: true,
      approvals: data.map((row) => {
        const clientOrganizationId = String(row.client_organization_id);
        return {
          id: String(row.id),
          agencyOrganizationId: String(row.agency_organization_id),
          clientOrganizationId,
          title: String(row.title),
          assetRef: row.asset_ref ? String(row.asset_ref) : null,
          version: Number(row.version) || 1,
          status: parseApprovalStatus(row.status),
          reviewerUserId: row.reviewer_user_id ? String(row.reviewer_user_id) : null,
          clientDisplayName: displayNames.get(clientOrganizationId) ?? null,
        };
      }),
    };
  } catch {
    return { available: false, approvals: [] };
  }
}

function parseReportStatus(value: unknown): AgencyReportStatus {
  if (value === "draft" || value === "published" || value === "archived") {
    return value;
  }
  return "draft";
}

function parseReportMetrics(value: unknown): Record<string, number> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (typeof v === "number" && Number.isFinite(v) && v >= 0) {
      out[k] = v;
    }
  }
  return Object.keys(out).length > 0 ? out : null;
}

/** Load client reports for an agency — empty when unavailable; never invent metrics. */
export async function loadAgencyReports(
  agencyOrganizationId: string,
): Promise<{ available: boolean; reports: AgencyClientReport[] }> {
  if (!dashboardSupabaseReady()) {
    return { available: false, reports: [] };
  }

  try {
    const supabase = await createDashboardSupabase();
    const { data, error } = await supabase
      .from("agency_client_reports")
      .select(
        "id, agency_organization_id, client_organization_id, title, source_label, status, metrics, period_start, period_end, exported_at",
      )
      .eq("agency_organization_id", agencyOrganizationId)
      .order("created_at", { ascending: false });

    if (error || !data) {
      return { available: false, reports: [] };
    }

    const clientIds = [
      ...new Set(data.map((row) => String(row.client_organization_id))),
    ];
    const displayNames = new Map<string, string | null>();
    if (clientIds.length > 0) {
      const { data: links } = await supabase
        .from("agency_client_links")
        .select("client_organization_id, display_name")
        .eq("agency_organization_id", agencyOrganizationId)
        .in("client_organization_id", clientIds);
      for (const link of links ?? []) {
        displayNames.set(
          String(link.client_organization_id),
          link.display_name ? String(link.display_name) : null,
        );
      }
    }

    return {
      available: true,
      reports: data.map((row) => {
        const clientOrganizationId = String(row.client_organization_id);
        return {
          id: String(row.id),
          agencyOrganizationId: String(row.agency_organization_id),
          clientOrganizationId,
          title: String(row.title),
          sourceLabel: String(row.source_label),
          status: parseReportStatus(row.status),
          metrics: parseReportMetrics(row.metrics),
          periodStart: row.period_start ? String(row.period_start) : null,
          periodEnd: row.period_end ? String(row.period_end) : null,
          exportedAt: row.exported_at ? String(row.exported_at) : null,
          clientDisplayName: displayNames.get(clientOrganizationId) ?? null,
        };
      }),
    };
  } catch {
    return { available: false, reports: [] };
  }
}
