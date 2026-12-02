import { isFeatureEnabled } from "../feature-flags";
import { dashboardSupabaseReady } from "../supabase";
import {
  assertApprovalsAllowed,
  assertBrandingAllowed,
  assertClientsAllowed,
  assertReportsAllowed,
  assertTasksAllowed,
  assertTeamAllowed,
  evaluateAgencyGates,
  type AgencyGateStatus,
} from "./gates";
import {
  validateClientCreate,
  filterAuthorizedClients,
  detectDuplicateActiveLink,
  authorizeClientLinkMutation,
  assertLinkBelongsToAgency,
  revokeClientLink,
} from "./clients";
import {
  assertCanInviteRole,
  authorizeTeamInviteMutation,
  detectDuplicatePendingInvite,
  validateInvitationCreate,
  acceptInvitation,
} from "./invitations";
import { validateApprovalRequest, canDecideApproval, decideApproval } from "./approvals";
import { validateTaskCreate, canAssignTask, transitionTask } from "./tasks";
import { validateReportCreate, filterReportsForClients } from "./reports";
import { validateBrandingUpdate } from "./branding";
import {
  reserveClientSlot,
  releaseClientSlot,
  reserveSeatSlot,
  defaultQuotaSnapshot,
} from "./quotas";
import { buildDashboardTotals } from "./dashboard";
import { canPerform } from "./permissions";
import type {
  AgencyApprovalRequest,
  AgencyClientLink,
  AgencyClientReport,
  AgencyQuotaSnapshot,
  AgencyTask,
  AgencyTeamInvitation,
  AgencyTeamRole,
} from "./types";

export function getAgencyGates(env?: Record<string, string | undefined>): AgencyGateStatus {
  return evaluateAgencyGates({
    agencyClientsLive: isFeatureEnabled("agencyClientsLive"),
    supabaseReady: dashboardSupabaseReady(),
    env: env ?? process.env,
  });
}

export function listAuthorizedClients(input: {
  agencyOrganizationId: string;
  links: AgencyClientLink[];
  gates?: AgencyGateStatus;
}): { ok: true; clients: AgencyClientLink[] } | { ok: false; error: string } {
  const gates = input.gates ?? getAgencyGates();
  try {
    assertClientsAllowed(gates);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "agency_clients_gated" };
  }
  return {
    ok: true,
    clients: filterAuthorizedClients(input.links, input.agencyOrganizationId),
  };
}

export function createClientLink(input: {
  agencyOrganizationId: string;
  clientOrganizationId: string;
  displayName?: string | null;
  existing: AgencyClientLink[];
  quota: AgencyQuotaSnapshot;
  gates?: AgencyGateStatus;
  orgType?: string;
  orgRole?: string;
  canManageOrg?: boolean;
}):
  | { ok: true; quota: AgencyQuotaSnapshot }
  | { ok: false; error: string } {
  const gates = input.gates ?? getAgencyGates();
  try {
    assertClientsAllowed(gates);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "agency_clients_gated" };
  }

  if (input.orgType != null || input.orgRole != null || input.canManageOrg != null) {
    const authz = authorizeClientLinkMutation({
      orgType: input.orgType ?? "agency",
      orgRole: input.orgRole ?? "owner",
      canManageOrg: input.canManageOrg ?? true,
    });
    if (!authz.ok) return authz;
  }

  const valid = validateClientCreate(input);
  if (!valid.ok) return valid;

  if (
    detectDuplicateActiveLink(
      input.existing,
      input.agencyOrganizationId,
      input.clientOrganizationId,
    )
  ) {
    return { ok: false, error: "duplicate_client" };
  }

  const reserved = reserveClientSlot(input.quota);
  if (!reserved.allowed) return { ok: false, error: reserved.error };
  return { ok: true, quota: reserved.snapshot };
}

export function revokeAuthorizedClientLink(input: {
  link: AgencyClientLink;
  agencyOrganizationId: string;
  revokedAt: string;
  quota: AgencyQuotaSnapshot;
  gates?: AgencyGateStatus;
  orgType?: string;
  orgRole?: string;
  canManageOrg?: boolean;
}):
  | { ok: true; link: AgencyClientLink; quota: AgencyQuotaSnapshot }
  | { ok: false; error: string } {
  const gates = input.gates ?? getAgencyGates();
  try {
    assertClientsAllowed(gates);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "agency_clients_gated" };
  }

  if (input.orgType != null || input.orgRole != null || input.canManageOrg != null) {
    const authz = authorizeClientLinkMutation({
      orgType: input.orgType ?? "agency",
      orgRole: input.orgRole ?? "owner",
      canManageOrg: input.canManageOrg ?? true,
    });
    if (!authz.ok) return authz;
  }

  const owned = assertLinkBelongsToAgency(input.link, input.agencyOrganizationId);
  if (!owned.ok) return owned;

  if (input.link.status !== "active" || input.link.revokedAt != null) {
    return { ok: false, error: "already_revoked" };
  }

  return {
    ok: true,
    link: revokeClientLink(input.link, input.revokedAt),
    quota: releaseClientSlot(input.quota),
  };
}

export function inviteTeamMember(input: {
  email: string;
  teamRole: AgencyTeamRole;
  expiresAt: string;
  now: string;
  quota: AgencyQuotaSnapshot;
  existing?: AgencyTeamInvitation[];
  agencyOrganizationId?: string;
  gates?: AgencyGateStatus;
  orgType?: string;
  orgRole?: string;
  canManageOrg?: boolean;
}):
  | { ok: true; quota: AgencyQuotaSnapshot }
  | { ok: false; error: string } {
  const gates = input.gates ?? getAgencyGates();
  try {
    assertTeamAllowed(gates);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "agency_team_gated" };
  }

  if (input.orgType != null || input.orgRole != null || input.canManageOrg != null) {
    const authz = authorizeTeamInviteMutation({
      orgType: input.orgType ?? "agency",
      orgRole: input.orgRole ?? "owner",
      canManageOrg: input.canManageOrg ?? true,
    });
    if (!authz.ok) return authz;

    const grant = assertCanInviteRole({
      orgRole: input.orgRole ?? "owner",
      teamRole: input.teamRole,
    });
    if (!grant.ok) return grant;
  }

  const valid = validateInvitationCreate(input);
  if (!valid.ok) return valid;

  if (
    input.existing &&
    input.agencyOrganizationId &&
    detectDuplicatePendingInvite(
      input.existing,
      input.agencyOrganizationId,
      input.email,
      input.now,
    )
  ) {
    return { ok: false, error: "duplicate_invite" };
  }

  const reserved = reserveSeatSlot(input.quota);
  if (!reserved.allowed) return { ok: false, error: reserved.error };
  return { ok: true, quota: reserved.snapshot };
}

export function acceptTeamInvitation(input: {
  invite: AgencyTeamInvitation;
  now: string;
  gates?: AgencyGateStatus;
}): ReturnType<typeof acceptInvitation> {
  const gates = input.gates ?? getAgencyGates();
  try {
    assertTeamAllowed(gates);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "agency_team_gated" };
  }
  return acceptInvitation(input.invite, input.now);
}

export function createApproval(input: {
  title: string;
  assetRef?: string | null;
  role: AgencyTeamRole | null;
  linkActive: boolean;
  permissionRevoked: boolean;
  gates?: AgencyGateStatus;
}): { ok: true } | { ok: false; error: string } {
  const gates = input.gates ?? getAgencyGates();
  try {
    assertApprovalsAllowed(gates);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "agency_approvals_gated" };
  }
  if (
    !canPerform({
      role: input.role,
      action: "client:write",
      linkActive: input.linkActive,
      permissionRevoked: input.permissionRevoked,
    })
  ) {
    return { ok: false, error: "forbidden" };
  }
  return validateApprovalRequest(input);
}

export function decideClientApproval(input: {
  request: AgencyApprovalRequest;
  decision: "approved" | "rejected" | "canceled";
  role: AgencyTeamRole | null;
  linkActive: boolean;
  permissionRevoked: boolean;
  reviewerUserId: string | null;
  actorUserId: string;
  gates?: AgencyGateStatus;
}): ReturnType<typeof decideApproval> | { ok: false; error: string } {
  const gates = input.gates ?? getAgencyGates();
  try {
    assertApprovalsAllowed(gates);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "agency_approvals_gated" };
  }
  if (
    !canDecideApproval({
      role: input.role,
      linkActive: input.linkActive,
      permissionRevoked: input.permissionRevoked,
      reviewerUserId: input.reviewerUserId,
      actorUserId: input.actorUserId,
    })
  ) {
    return { ok: false, error: "forbidden" };
  }
  return decideApproval(input.request, input.decision);
}

export function createAgencyTask(input: {
  title: string;
  description?: string | null;
  dueAt?: string | null;
  assigneeUserId: string | null;
  assigneeAuthorized: boolean;
  role: AgencyTeamRole | null;
  linkActive: boolean;
  permissionRevoked: boolean;
  gates?: AgencyGateStatus;
}): { ok: true } | { ok: false; error: string } {
  const gates = input.gates ?? getAgencyGates();
  try {
    assertTasksAllowed(gates);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "agency_tasks_gated" };
  }
  const valid = validateTaskCreate(input);
  if (!valid.ok) return valid;
  if (input.assigneeUserId) {
    if (
      !canAssignTask({
        actorRole: input.role,
        linkActive: input.linkActive,
        permissionRevoked: input.permissionRevoked,
        assigneeAuthorized: input.assigneeAuthorized,
      })
    ) {
      return { ok: false, error: "forbidden_assignee" };
    }
  }
  return { ok: true };
}

export function updateTaskStatus(input: {
  task: AgencyTask;
  to: AgencyTask["status"];
  gates?: AgencyGateStatus;
}): ReturnType<typeof transitionTask> {
  const gates = input.gates ?? getAgencyGates();
  try {
    assertTasksAllowed(gates);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "agency_tasks_gated" };
  }
  return transitionTask(input.task, input.to);
}

export function createClientReport(input: {
  title: string;
  sourceLabel: string;
  metrics?: Record<string, number> | null;
  role: AgencyTeamRole | null;
  linkActive: boolean;
  permissionRevoked: boolean;
  gates?: AgencyGateStatus;
}): { ok: true } | { ok: false; error: string } {
  const gates = input.gates ?? getAgencyGates();
  try {
    assertReportsAllowed(gates);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "agency_reports_gated" };
  }
  if (
    !canPerform({
      role: input.role,
      action: "client:report",
      linkActive: input.linkActive,
      permissionRevoked: input.permissionRevoked,
    })
  ) {
    return { ok: false, error: "forbidden" };
  }
  return validateReportCreate(input);
}

export function updateAgencyBranding(input: {
  displayName?: string | null;
  logoStoragePath?: string | null;
  primaryColor?: string | null;
  accentColor?: string | null;
  disclosureText?: string;
  whiteLabelEnabled?: boolean;
  gates?: AgencyGateStatus;
}): ReturnType<typeof validateBrandingUpdate> {
  const gates = input.gates ?? getAgencyGates();
  try {
    assertBrandingAllowed(gates);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "agency_branding_gated" };
  }
  return validateBrandingUpdate(input);
}

export function agencyDashboard(input: {
  agencyOrganizationId: string;
  links: AgencyClientLink[];
  tasks: AgencyTask[];
  approvals: AgencyApprovalRequest[];
  reports: AgencyClientReport[];
  gates?: AgencyGateStatus;
}) {
  const gates = input.gates ?? getAgencyGates();
  const available = gates.agencyClientsLiveFlag && gates.supabaseReady;
  const authorized = filterAuthorizedClients(input.links, input.agencyOrganizationId);
  const clientIds = new Set(authorized.map((c) => c.clientOrganizationId));
  const reports = filterReportsForClients(input.reports, clientIds);
  return buildDashboardTotals({
    ...input,
    reports,
    available,
  });
}

export { defaultQuotaSnapshot };
