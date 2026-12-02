/** Agency management domain types — no fabricated clients/metrics. */

export type AgencyTeamRole = "owner" | "manager" | "staff";

export type AgencyClientLinkStatus = "active" | "revoked";

export type AgencyInvitationStatus =
  | "pending"
  | "accepted"
  | "expired"
  | "revoked"
  | "canceled";

export type AgencyTaskStatus = "todo" | "in_progress" | "blocked" | "done" | "canceled";

export type AgencyApprovalStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "superseded"
  | "canceled";

export type AgencyReportStatus = "draft" | "published" | "archived";

export type AgencyPermissionAction =
  | "client:read"
  | "client:write"
  | "client:approve"
  | "client:report"
  | "client:assign"
  | "team:invite"
  | "team:remove"
  | "settings:manage"
  | "billing:view";

export type AgencyWorkspaceSettings = {
  agencyOrganizationId: string;
  displayName: string | null;
  timezone: string;
  defaultCurrency: "INR";
  notes: string | null;
};

export type AgencyClientLink = {
  id: string;
  agencyOrganizationId: string;
  clientOrganizationId: string;
  status: AgencyClientLinkStatus;
  displayName: string | null;
  revokedAt: string | null;
};

export type AgencyTeamInvitation = {
  id: string;
  agencyOrganizationId: string;
  email: string;
  teamRole: AgencyTeamRole;
  status: AgencyInvitationStatus;
  expiresAt: string;
  acceptedAt: string | null;
};

export type AgencyClientPermission = {
  agencyOrganizationId: string;
  clientOrganizationId: string;
  userId: string;
  teamRole: AgencyTeamRole;
  revokedAt: string | null;
};

export type AgencyTask = {
  id: string;
  agencyOrganizationId: string;
  clientOrganizationId: string;
  title: string;
  description?: string | null;
  status: AgencyTaskStatus;
  assigneeUserId: string | null;
  dueAt: string | null;
  /** Client display name when joined from link; never invented. */
  clientDisplayName?: string | null;
};

export type AgencyApprovalRequest = {
  id: string;
  agencyOrganizationId: string;
  clientOrganizationId: string;
  title: string;
  assetRef?: string | null;
  version: number;
  status: AgencyApprovalStatus;
  reviewerUserId: string | null;
  /** Client display name when joined from link; never invented. */
  clientDisplayName?: string | null;
};

export type AgencyClientReport = {
  id: string;
  agencyOrganizationId: string;
  clientOrganizationId: string;
  title: string;
  sourceLabel: string;
  status: AgencyReportStatus;
  metrics: Record<string, number> | null;
  periodStart?: string | null;
  periodEnd?: string | null;
  exportedAt?: string | null;
  /** Client display name when joined from link; never invented. */
  clientDisplayName?: string | null;
};

export type AgencyBranding = {
  agencyOrganizationId: string;
  /** From agency_workspace_settings.display_name when loaded. */
  displayName?: string | null;
  logoStoragePath: string | null;
  primaryColor: string | null;
  accentColor: string | null;
  disclosureText: string;
  whiteLabelEnabled: boolean;
};

export type AgencyQuotaSnapshot = {
  agencyOrganizationId: string;
  clientsUsed: number;
  seatsUsed: number;
  clientsLimit: number;
  seatsLimit: number;
  planCode: string | null;
};

export type AgencyDashboardTotals = {
  clientCount: number;
  openTasks: number;
  pendingApprovals: number;
  /** Only when sourced metrics exist; never invent zeros as verified. */
  reportCount: number;
  available: boolean;
};
