import type {
  AgencyApprovalRequest,
  AgencyClientLink,
  AgencyClientReport,
  AgencyDashboardTotals,
  AgencyTask,
} from "./types";
import { filterAuthorizedClients } from "./clients";

/**
 * Aggregate only explicitly authorized clients.
 * Totals must reconcile with filtered sets — never invent metrics.
 */
export function buildDashboardTotals(input: {
  agencyOrganizationId: string;
  links: AgencyClientLink[];
  tasks: AgencyTask[];
  approvals: AgencyApprovalRequest[];
  reports: AgencyClientReport[];
  available: boolean;
}): AgencyDashboardTotals {
  if (!input.available) {
    return {
      clientCount: 0,
      openTasks: 0,
      pendingApprovals: 0,
      reportCount: 0,
      available: false,
    };
  }

  const clients = filterAuthorizedClients(input.links, input.agencyOrganizationId);
  const clientIds = new Set(clients.map((c) => c.clientOrganizationId));

  const openTasks = input.tasks.filter(
    (t) =>
      clientIds.has(t.clientOrganizationId) &&
      t.agencyOrganizationId === input.agencyOrganizationId &&
      t.status !== "done" &&
      t.status !== "canceled",
  ).length;

  const pendingApprovals = input.approvals.filter(
    (a) =>
      clientIds.has(a.clientOrganizationId) &&
      a.agencyOrganizationId === input.agencyOrganizationId &&
      a.status === "pending",
  ).length;

  const reportCount = input.reports.filter(
    (r) =>
      clientIds.has(r.clientOrganizationId) &&
      r.agencyOrganizationId === input.agencyOrganizationId &&
      r.status === "published",
  ).length;

  return {
    clientCount: clients.length,
    openTasks,
    pendingApprovals,
    reportCount,
    available: true,
  };
}

export function reconcileDashboardFilters(input: {
  totals: AgencyDashboardTotals;
  clientFilter: string | null;
  authorizedClientIds: string[];
}): { ok: true } | { ok: false; error: "unauthorized_filter" | "totals_mismatch" } {
  if (input.clientFilter && !input.authorizedClientIds.includes(input.clientFilter)) {
    return { ok: false, error: "unauthorized_filter" };
  }
  if (!input.totals.available) return { ok: true };
  if (input.totals.clientCount > input.authorizedClientIds.length) {
    return { ok: false, error: "totals_mismatch" };
  }
  return { ok: true };
}
