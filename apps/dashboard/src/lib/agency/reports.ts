import { canPerform } from "./permissions";
import type { AgencyClientReport, AgencyTeamRole } from "./types";

export function validateReportCreate(input: {
  title: string;
  sourceLabel: string;
  metrics?: Record<string, number> | null;
  periodStart?: string | null;
  periodEnd?: string | null;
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
  return { ok: true };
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
