import type { OrgMemberRole, SelfServeRole } from "@growexa/auth";
import { canPerform } from "./permissions";
import type {
  AgencyClientReport,
  AgencyReportStatus,
  AgencyTeamRole,
} from "./types";

const TRANSITIONS: Record<AgencyReportStatus, readonly AgencyReportStatus[]> = {
  draft: ["published", "archived"],
  published: ["archived"],
  archived: [],
};

export function allowedReportTransitions(
  status: AgencyReportStatus,
): readonly AgencyReportStatus[] {
  return TRANSITIONS[status];
}

export function validateReportCreate(input: {
  title: string;
  sourceLabel: string;
  metrics?: Record<string, number> | null;
  periodStart?: string | null;
  periodEnd?: string | null;
  clientOrganizationId?: string;
}): { ok: true } | { ok: false; error: string } {
  const title = input.title.trim();
  if (title.length < 1 || title.length > 200) {
    return { ok: false, error: "invalid_title" };
  }
  const source = input.sourceLabel.trim();
  if (source.length < 1 || source.length > 64) {
    return { ok: false, error: "invalid_source" };
  }
  if (input.metrics) {
    for (const [k, v] of Object.entries(input.metrics)) {
      if (!k || typeof v !== "number" || !Number.isFinite(v) || v < 0) {
        return { ok: false, error: "invalid_metrics" };
      }
    }
  }
  if (input.periodStart && input.periodEnd) {
    if (input.periodEnd < input.periodStart) {
      return { ok: false, error: "invalid_period" };
    }
  }
  if (input.clientOrganizationId != null) {
    const id = input.clientOrganizationId.trim();
    if (!id) return { ok: false, error: "invalid_input" };
  }
  return { ok: true };
}

/** Server-side gate for create — agency workspace + org:manage equivalent. */
export function authorizeReportWrite(input: {
  orgType: SelfServeRole | string;
  orgRole: OrgMemberRole | string;
  canManageOrg: boolean;
}): { ok: true } | { ok: false; error: "forbidden" | "not_agency_workspace" } {
  if (input.orgType !== "agency") {
    return { ok: false, error: "not_agency_workspace" };
  }
  if (!input.canManageOrg) {
    return { ok: false, error: "forbidden" };
  }
  if (input.orgRole !== "owner" && input.orgRole !== "admin") {
    return { ok: false, error: "forbidden" };
  }
  return { ok: true };
}

/** Cross-tenant denial — report must belong to active agency workspace. */
export function assertReportBelongsToAgency(
  report: AgencyClientReport,
  agencyOrganizationId: string,
): { ok: true } | { ok: false; error: "forbidden" } {
  if (report.agencyOrganizationId !== agencyOrganizationId) {
    return { ok: false, error: "forbidden" };
  }
  return { ok: true };
}

export function validateReportStatus(
  value: string,
): { ok: true; status: AgencyReportStatus } | { ok: false; error: string } {
  if (value === "draft" || value === "published" || value === "archived") {
    return { ok: true, status: value };
  }
  return { ok: false, error: "invalid_status" };
}

export function transitionReport(
  report: AgencyClientReport,
  to: AgencyReportStatus,
): { ok: true; report: AgencyClientReport } | { ok: false; error: string } {
  const allowed = TRANSITIONS[report.status];
  if (!allowed.includes(to)) {
    return { ok: false, error: "invalid_transition" };
  }
  return {
    ok: true,
    report: {
      ...report,
      status: to,
      exportedAt:
        to === "published" && !report.exportedAt
          ? new Date().toISOString()
          : report.exportedAt,
    },
  };
}

/** Cross-client leakage guard — report must match authorized client. */
export function canAccessReport(input: {
  report: AgencyClientReport;
  agencyOrganizationId: string;
  authorizedClientIds: string[];
  role: AgencyTeamRole | null;
  linkActive: boolean;
  permissionRevoked: boolean;
}): boolean {
  if (input.report.agencyOrganizationId !== input.agencyOrganizationId) return false;
  if (!input.authorizedClientIds.includes(input.report.clientOrganizationId)) {
    return false;
  }
  return canPerform({
    role: input.role,
    action: "client:report",
    linkActive: input.linkActive,
    permissionRevoked: input.permissionRevoked,
  });
}

export function filterReportsForClients(
  reports: AgencyClientReport[],
  authorizedClientIds: Set<string>,
): AgencyClientReport[] {
  return reports.filter((r) => authorizedClientIds.has(r.clientOrganizationId));
}
