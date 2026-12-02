import assert from "node:assert/strict";
import test from "node:test";
import { evaluateAgencyGates } from "./gates";
import {
  canPerform,
  assertNoPrivilegeEscalation,
  permissionsForRole,
} from "./permissions";
import {
  resolveActiveWorkspace,
  assertWorkspaceMembership,
  validateWorkspaceSettings,
  authorizeSettingsWrite,
} from "./workspace";
import { mapWorkspaceSettingsRpcError } from "./workspace-errors";
import {
  validateClientCreate,
  isClientAuthorized,
  revokeClientLink,
  filterAuthorizedClients,
  detectDuplicateActiveLink,
  authorizeClientLinkMutation,
  assertLinkBelongsToAgency,
} from "./clients";
import {
  createClientLink,
  revokeAuthorizedClientLink,
  inviteTeamMember,
} from "./service";
import { mapRpcError } from "./client-link-errors";
import {
  validateInvitationCreate,
  acceptInvitation,
  invitationUsable,
  defaultInvitationExpiry,
  authorizeTeamInviteMutation,
  assertCanInviteRole,
  assertInviteBelongsToAgency,
  detectDuplicatePendingInvite,
  revokeInvitation,
  createInvitationToken,
  hashInvitationToken,
  orgRoleForTeamRole,
  buildInviteRedeemPath,
  validateInviteToken,
} from "./invitations";
import { mapInviteRpcError } from "./invitation-errors";
import { canRemoveMember, buildMembershipAudit } from "./team";
import {
  validateApprovalRequest,
  canDecideApproval,
  decideApproval,
  supersedeApproval,
  authorizeApprovalCreate,
  assertApprovalBelongsToAgency,
  validateApprovalDecision,
} from "./approvals";
import { mapApprovalRpcError } from "./approval-errors";
import {
  validateTaskCreate,
  canAssignTask,
  transitionTask,
  isOverdue,
  authorizeTaskWrite,
  assertTaskBelongsToAgency,
  validateTaskStatus,
  allowedTaskTransitions,
} from "./tasks";
import { mapTaskRpcError } from "./task-errors";
import {
  validateReportCreate,
  canAccessReport,
  filterReportsForClients,
  authorizeReportWrite,
  assertReportBelongsToAgency,
  validateReportStatus,
  transitionReport,
  allowedReportTransitions,
} from "./reports";
import { mapReportRpcError } from "./report-errors";
import {
  validateBrandingUpdate,
  defaultBranding,
  authorizeBrandingWrite,
  assertBrandingBelongsToAgency,
} from "./branding";
import { mapBrandingRpcError } from "./branding-errors";
import {
  reserveClientSlot,
  releaseClientSlot,
  reserveSeatSlot,
  accessAllowedAfterRevocation,
  defaultQuotaSnapshot,
} from "./quotas";
import { buildDashboardTotals, reconcileDashboardFilters } from "./dashboard";
import type {
  AgencyApprovalRequest,
  AgencyBranding,
  AgencyClientLink,
  AgencyClientReport,
  AgencyTask,
  AgencyTeamInvitation,
} from "./types";

const AGENCY = "agency-1";
const CLIENT_A = "client-a";
const CLIENT_B = "client-b";

function liveGates(env: Record<string, string | undefined> = {}) {
  return evaluateAgencyGates({
    agencyClientsLive: true,
    supabaseReady: true,
    env,
  });
}

test("gates: fail-closed without supabase; live when ready", () => {
  const off = evaluateAgencyGates({
    agencyClientsLive: false,
    supabaseReady: false,
    env: {},
  });
  assert.equal(off.agencyClientsLiveFlag, false);
  assert.equal(off.supabaseReady, false);
  assert.ok(off.reasons.some((r) => /supabase/i.test(r)));

  const on = liveGates({});
  assert.equal(on.agencyClientsLiveFlag, true);
  assert.equal(on.approvalsAllowed, true);
  assert.equal(on.tasksAllowed, true);
  assert.equal(on.reportsAllowed, true);
  assert.equal(on.brandingAllowed, true);
  assert.equal(on.settingsAllowed, true);

  const disabled = liveGates({ GROWEXA_AGENCY_TASKS_LIVE: "false" });
  assert.equal(disabled.tasksAllowed, false);

  const settingsOff = liveGates({ GROWEXA_AGENCY_SETTINGS_LIVE: "0" });
  assert.equal(settingsOff.settingsAllowed, false);
});

test("workspace: membership boundary + switcher + settings authz", () => {
  const memberships = [
    { organizationId: AGENCY },
    { organizationId: "other" },
  ];
  assert.equal(resolveActiveWorkspace({ memberships, requestedId: "other" })?.organizationId, "other");
  assert.equal(
    resolveActiveWorkspace({ memberships, requestedId: "missing" })?.organizationId,
    AGENCY,
  );
  assert.equal(assertWorkspaceMembership(memberships, AGENCY), true);
  assert.equal(assertWorkspaceMembership(memberships, "x"), false);

  const badTz = validateWorkspaceSettings({ timezone: "not-a-zone" });
  assert.equal(badTz.ok, false);
  const ok = validateWorkspaceSettings({
    displayName: "Acme Agency",
    timezone: "Asia/Kolkata",
    notes: "Internal note",
  });
  assert.equal(ok.ok, true);

  assert.equal(
    authorizeSettingsWrite({
      orgType: "agency",
      orgRole: "owner",
      canManageOrg: true,
    }).ok,
    true,
  );
  assert.equal(
    authorizeSettingsWrite({
      orgType: "agency",
      orgRole: "member",
      canManageOrg: false,
    }).ok,
    false,
  );
  assert.equal(
    authorizeSettingsWrite({
      orgType: "business",
      orgRole: "owner",
      canManageOrg: true,
    }).ok,
    false,
  );
  assert.equal(mapWorkspaceSettingsRpcError("invalid_timezone"), "invalid_timezone");
  assert.equal(mapWorkspaceSettingsRpcError("forbidden"), "forbidden");
});

test("invites: redeem helpers + role map (no fake SMTP)", () => {
  assert.equal(orgRoleForTeamRole("owner"), "owner");
  assert.equal(orgRoleForTeamRole("manager"), "admin");
  assert.equal(orgRoleForTeamRole("staff"), "member");

  const { token, tokenHash } = createInvitationToken();
  assert.equal(hashInvitationToken(token), tokenHash);
  assert.equal(validateInviteToken(token).ok, true);
  assert.equal(validateInviteToken("short").ok, false);
  assert.ok(buildInviteRedeemPath(token).startsWith("/invite/agency?token="));
  assert.equal(mapInviteRpcError("email_mismatch"), "email_mismatch");
  assert.equal(mapInviteRpcError("invitation_expired"), "invitation_expired");
});

test("clients: explicit link only; revocation immediate; no duplicates", () => {
  const same = validateClientCreate({
    agencyOrganizationId: AGENCY,
    clientOrganizationId: AGENCY,
  });
  assert.equal(same.ok, false);

  const link: AgencyClientLink = {
    id: "l1",
    agencyOrganizationId: AGENCY,
    clientOrganizationId: CLIENT_A,
    status: "active",
    displayName: "Client A",
    revokedAt: null,
  };
  assert.equal(isClientAuthorized([link], AGENCY, CLIENT_A), true);
  assert.equal(isClientAuthorized([link], AGENCY, CLIENT_B), false);

  const revoked = revokeClientLink(link, "2026-12-02T00:00:00.000Z");
  assert.equal(isClientAuthorized([revoked], AGENCY, CLIENT_A), false);
  assert.equal(filterAuthorizedClients([revoked], AGENCY).length, 0);
  assert.equal(detectDuplicateActiveLink([link], AGENCY, CLIENT_A), true);
});

test("clients: write authz deny cross-tenant + non-agency + member role", () => {
  assert.equal(
    authorizeClientLinkMutation({
      orgType: "business",
      orgRole: "owner",
      canManageOrg: true,
    }).ok,
    false,
  );
  assert.equal(
    authorizeClientLinkMutation({
      orgType: "agency",
      orgRole: "member",
      canManageOrg: false,
    }).ok,
    false,
  );
  assert.equal(
    authorizeClientLinkMutation({
      orgType: "agency",
      orgRole: "owner",
      canManageOrg: true,
    }).ok,
    true,
  );

  const link: AgencyClientLink = {
    id: "l1",
    agencyOrganizationId: AGENCY,
    clientOrganizationId: CLIENT_A,
    status: "active",
    displayName: "A",
    revokedAt: null,
  };
  assert.equal(assertLinkBelongsToAgency(link, "other-agency").ok, false);
  assert.equal(assertLinkBelongsToAgency(link, AGENCY).ok, true);

  const gates = liveGates();
  const quota = defaultQuotaSnapshot(AGENCY);
  const denied = createClientLink({
    agencyOrganizationId: AGENCY,
    clientOrganizationId: CLIENT_A,
    displayName: "A",
    existing: [],
    quota,
    gates,
    orgType: "agency",
    orgRole: "member",
    canManageOrg: false,
  });
  assert.equal(denied.ok, false);

  const created = createClientLink({
    agencyOrganizationId: AGENCY,
    clientOrganizationId: CLIENT_A,
    displayName: "A",
    existing: [],
    quota,
    gates,
    orgType: "agency",
    orgRole: "owner",
    canManageOrg: true,
  });
  assert.equal(created.ok, true);

  const cross = revokeAuthorizedClientLink({
    link,
    agencyOrganizationId: "other-agency",
    revokedAt: "2026-12-02T00:00:00.000Z",
    quota: created.ok ? created.quota : quota,
    gates,
    orgType: "agency",
    orgRole: "owner",
    canManageOrg: true,
  });
  assert.equal(cross.ok, false);

  const revoked = revokeAuthorizedClientLink({
    link,
    agencyOrganizationId: AGENCY,
    revokedAt: "2026-12-02T00:00:00.000Z",
    quota: created.ok ? created.quota : quota,
    gates,
    orgType: "agency",
    orgRole: "owner",
    canManageOrg: true,
  });
  assert.equal(revoked.ok, true);
  if (revoked.ok) {
    assert.equal(revoked.link.status, "revoked");
    assert.ok(revoked.link.revokedAt);
  }

  assert.equal(mapRpcError("forbidden"), "forbidden");
  assert.equal(mapRpcError("duplicate_client"), "duplicate_client");
});

test("invitations: single-use + expiry", () => {
  const now = "2026-12-02T10:00:00.000Z";
  const expires = defaultInvitationExpiry(new Date(now), 7);
  const valid = validateInvitationCreate({
    email: "teammate@example.com",
    teamRole: "staff",
    expiresAt: expires,
    now,
  });
  assert.equal(valid.ok, true);

  const invite: AgencyTeamInvitation = {
    id: "i1",
    agencyOrganizationId: AGENCY,
    email: "teammate@example.com",
    teamRole: "staff",
    status: "pending",
    expiresAt: expires,
    acceptedAt: null,
  };
  const first = acceptInvitation(invite, now);
  assert.equal(first.ok, true);
  if (first.ok) {
    const second = acceptInvitation(first.invite, now);
    assert.equal(second.ok, false);
  }

  const expired: AgencyTeamInvitation = {
    ...invite,
    expiresAt: "2026-12-01T00:00:00.000Z",
  };
  assert.equal(invitationUsable(expired, now).ok, false);

  const revoked = revokeInvitation(invite);
  assert.equal(revoked.status, "revoked");
});

test("invitations: authz + privilege + duplicate + token hash", () => {
  assert.equal(
    authorizeTeamInviteMutation({
      orgType: "agency",
      orgRole: "owner",
      canManageOrg: true,
    }).ok,
    true,
  );
  assert.equal(
    authorizeTeamInviteMutation({
      orgType: "business",
      orgRole: "owner",
      canManageOrg: true,
    }).ok,
    false,
  );
  assert.equal(
    authorizeTeamInviteMutation({
      orgType: "agency",
      orgRole: "member",
      canManageOrg: false,
    }).ok,
    false,
  );

  assert.equal(assertCanInviteRole({ orgRole: "admin", teamRole: "owner" }).ok, false);
  assert.equal(assertCanInviteRole({ orgRole: "admin", teamRole: "staff" }).ok, true);
  assert.equal(assertCanInviteRole({ orgRole: "owner", teamRole: "owner" }).ok, true);

  const now = "2026-12-02T10:00:00.000Z";
  const expires = defaultInvitationExpiry(new Date(now), 7);
  const invite: AgencyTeamInvitation = {
    id: "i1",
    agencyOrganizationId: AGENCY,
    email: "teammate@example.com",
    teamRole: "staff",
    status: "pending",
    expiresAt: expires,
    acceptedAt: null,
  };
  assert.equal(assertInviteBelongsToAgency(invite, AGENCY).ok, true);
  assert.equal(assertInviteBelongsToAgency(invite, "other").ok, false);
  assert.equal(
    detectDuplicatePendingInvite([invite], AGENCY, "Teammate@Example.com", now),
    true,
  );

  const { token, tokenHash } = createInvitationToken();
  assert.equal(tokenHash.length, 64);
  assert.equal(hashInvitationToken(token), tokenHash);

  const quota = defaultQuotaSnapshot(AGENCY, "starter");
  const gates = liveGates();
  const invited = inviteTeamMember({
    email: "new@example.com",
    teamRole: "staff",
    expiresAt: expires,
    now,
    quota,
    existing: [invite],
    agencyOrganizationId: AGENCY,
    orgType: "agency",
    orgRole: "owner",
    canManageOrg: true,
    gates,
  });
  assert.equal(invited.ok, true);

  const denied = inviteTeamMember({
    email: "teammate@example.com",
    teamRole: "staff",
    expiresAt: expires,
    now,
    quota,
    existing: [invite],
    agencyOrganizationId: AGENCY,
    orgType: "agency",
    orgRole: "owner",
    canManageOrg: true,
    gates,
  });
  assert.equal(denied.ok, false);

  assert.equal(mapInviteRpcError("duplicate_invite"), "duplicate_invite");
  assert.equal(mapInviteRpcError("seat_limit"), "seat_limit");
  assert.equal(mapInviteRpcError("privilege_escalation"), "privilege_escalation");
});

test("team: audit + no privilege escalation", () => {
  const esc = assertNoPrivilegeEscalation("staff", "owner");
  assert.equal(esc.ok, false);
  assert.equal(assertNoPrivilegeEscalation("owner", "manager").ok, true);

  const remove = canRemoveMember({
    actorRole: "manager",
    targetRole: "staff",
    actorUserId: "u1",
    targetUserId: "u2",
  });
  assert.equal(remove.ok, true);

  const self = canRemoveMember({
    actorRole: "owner",
    targetRole: "staff",
    actorUserId: "u1",
    targetUserId: "u1",
  });
  assert.equal(self.ok, false);

  const audit = buildMembershipAudit({
    agencyOrganizationId: AGENCY,
    actorUserId: "u1",
    subjectEmail: "a@b.com",
    action: "invite",
    toRole: "staff",
    at: nowIso(),
  });
  assert.equal(audit.action, "invite");
});

test("permissions: default deny matrix", () => {
  assert.ok(!canPerform({
    role: null,
    action: "client:read",
    linkActive: true,
    permissionRevoked: false,
  }));
  assert.ok(!canPerform({
    role: "staff",
    action: "client:approve",
    linkActive: true,
    permissionRevoked: false,
  }));
  assert.ok(canPerform({
    role: "manager",
    action: "client:approve",
    linkActive: true,
    permissionRevoked: false,
  }));
  assert.ok(!canPerform({
    role: "owner",
    action: "settings:manage",
    linkActive: false,
    permissionRevoked: false,
  }));
  assert.ok(permissionsForRole("staff").includes("client:read"));
  assert.ok(!permissionsForRole("staff").includes("team:remove"));
});

test("approvals: reviewer scope + versioned decisions", () => {
  assert.equal(validateApprovalRequest({ title: "" }).ok, false);
  assert.equal(
    validateApprovalRequest({ title: "Ok", clientOrganizationId: "" }).ok,
    false,
  );
  assert.equal(validateApprovalDecision("approved").ok, true);
  assert.equal(validateApprovalDecision("nope").ok, false);

  assert.equal(
    authorizeApprovalCreate({
      orgType: "business",
      orgRole: "owner",
      canManageOrg: true,
    }).ok,
    false,
  );
  assert.equal(
    authorizeApprovalCreate({
      orgType: "agency",
      orgRole: "member",
      canManageOrg: false,
    }).ok,
    false,
  );
  assert.equal(
    authorizeApprovalCreate({
      orgType: "agency",
      orgRole: "owner",
      canManageOrg: true,
    }).ok,
    true,
  );

  const req: AgencyApprovalRequest = {
    id: "r1",
    agencyOrganizationId: AGENCY,
    clientOrganizationId: CLIENT_A,
    title: "Creative v1",
    version: 1,
    status: "pending",
    reviewerUserId: "reviewer-1",
  };
  assert.equal(assertApprovalBelongsToAgency(req, "other-agency").ok, false);
  assert.equal(assertApprovalBelongsToAgency(req, AGENCY).ok, true);
  assert.equal(
    canDecideApproval({
      role: "manager",
      linkActive: true,
      permissionRevoked: false,
      reviewerUserId: "reviewer-1",
      actorUserId: "other",
    }),
    false,
  );
  assert.equal(
    canDecideApproval({
      role: "manager",
      linkActive: true,
      permissionRevoked: false,
      reviewerUserId: "reviewer-1",
      actorUserId: "reviewer-1",
    }),
    true,
  );
  const decided = decideApproval(req, "approved");
  assert.equal(decided.ok, true);
  if (decided.ok) {
    assert.equal(decided.decisionVersion, 1);
    assert.equal(decideApproval(decided.request, "rejected").ok, false);
  }
  const next = supersedeApproval(req);
  assert.equal(next.status, "superseded");
  assert.equal(mapApprovalRpcError("link_inactive"), "link_inactive");
  assert.equal(mapApprovalRpcError("not_pending"), "not_pending");
  assert.equal(mapApprovalRpcError("invalid_title"), "invalid_title");
  assert.equal(next.version, 2);
});

test("tasks: assignee auth + transitions + overdue", () => {
  assert.equal(validateTaskCreate({ title: "Ship" }).ok, true);
  assert.equal(
    validateTaskCreate({ title: "Ship", clientOrganizationId: "" }).ok,
    false,
  );
  assert.equal(validateTaskStatus("in_progress").ok, true);
  assert.equal(validateTaskStatus("nope").ok, false);

  assert.equal(
    authorizeTaskWrite({
      orgType: "business",
      orgRole: "owner",
      canManageOrg: true,
    }).ok,
    false,
  );
  assert.equal(
    authorizeTaskWrite({
      orgType: "agency",
      orgRole: "member",
      canManageOrg: false,
    }).ok,
    false,
  );
  assert.equal(
    authorizeTaskWrite({
      orgType: "agency",
      orgRole: "owner",
      canManageOrg: true,
    }).ok,
    true,
  );

  assert.equal(
    canAssignTask({
      actorRole: "staff",
      linkActive: true,
      permissionRevoked: false,
      assigneeAuthorized: true,
    }),
    true,
  );
  assert.equal(
    canAssignTask({
      actorRole: "staff",
      linkActive: true,
      permissionRevoked: false,
      assigneeAuthorized: false,
    }),
    false,
  );

  const task: AgencyTask = {
    id: "t1",
    agencyOrganizationId: AGENCY,
    clientOrganizationId: CLIENT_A,
    title: "Follow up",
    status: "todo",
    assigneeUserId: "u2",
    dueAt: "2026-12-01T00:00:00.000Z",
  };
  assert.equal(assertTaskBelongsToAgency(task, "other-agency").ok, false);
  assert.equal(assertTaskBelongsToAgency(task, AGENCY).ok, true);
  assert.deepEqual([...allowedTaskTransitions("todo")], [
    "in_progress",
    "blocked",
    "canceled",
  ]);
  const moved = transitionTask(task, "in_progress");
  assert.equal(moved.ok, true);
  assert.equal(transitionTask(task, "done").ok, false);
  assert.equal(isOverdue(task, "2026-12-02T00:00:00.000Z"), true);
  assert.equal(
    isOverdue({ ...task, status: "done" }, "2026-12-02T00:00:00.000Z"),
    false,
  );
  assert.equal(mapTaskRpcError("link_inactive"), "link_inactive");
  assert.equal(mapTaskRpcError("invalid_transition"), "invalid_transition");
  assert.equal(mapTaskRpcError("forbidden_assignee"), "forbidden_assignee");
  assert.equal(mapTaskRpcError("invalid_title"), "invalid_title");
});

test("dashboard: only authorized clients; totals reconcile", () => {
  const links: AgencyClientLink[] = [
    {
      id: "l1",
      agencyOrganizationId: AGENCY,
      clientOrganizationId: CLIENT_A,
      status: "active",
      displayName: "A",
      revokedAt: null,
    },
    {
      id: "l2",
      agencyOrganizationId: AGENCY,
      clientOrganizationId: CLIENT_B,
      status: "revoked",
      displayName: "B",
      revokedAt: "2026-12-01T00:00:00.000Z",
    },
  ];
  const tasks: AgencyTask[] = [
    {
      id: "t1",
      agencyOrganizationId: AGENCY,
      clientOrganizationId: CLIENT_A,
      title: "A task",
      status: "todo",
      assigneeUserId: null,
      dueAt: null,
    },
    {
      id: "t2",
      agencyOrganizationId: AGENCY,
      clientOrganizationId: CLIENT_B,
      title: "B leaked",
      status: "todo",
      assigneeUserId: null,
      dueAt: null,
    },
  ];
  const totals = buildDashboardTotals({
    agencyOrganizationId: AGENCY,
    links,
    tasks,
    approvals: [],
    reports: [],
    available: true,
  });
  assert.equal(totals.clientCount, 1);
  assert.equal(totals.openTasks, 1);

  const ok = reconcileDashboardFilters({
    totals,
    clientFilter: CLIENT_A,
    authorizedClientIds: [CLIENT_A],
  });
  assert.equal(ok.ok, true);
  const bad = reconcileDashboardFilters({
    totals,
    clientFilter: CLIENT_B,
    authorizedClientIds: [CLIENT_A],
  });
  assert.equal(bad.ok, false);
});

test("reports: create/publish/archive + no cross-client leakage", () => {
  assert.equal(
    validateReportCreate({ title: "Q1", sourceLabel: "crm", metrics: { leads: -1 } }).ok,
    false,
  );
  assert.equal(
    validateReportCreate({
      title: "Q1",
      sourceLabel: "self_reported",
      clientOrganizationId: "",
    }).ok,
    false,
  );
  assert.equal(
    validateReportCreate({
      title: "Q1",
      sourceLabel: "self_reported",
      metrics: null,
    }).ok,
    true,
  );
  assert.equal(validateReportStatus("published").ok, true);
  assert.equal(validateReportStatus("nope").ok, false);

  assert.equal(
    authorizeReportWrite({
      orgType: "business",
      orgRole: "owner",
      canManageOrg: true,
    }).ok,
    false,
  );
  assert.equal(
    authorizeReportWrite({
      orgType: "agency",
      orgRole: "member",
      canManageOrg: false,
    }).ok,
    false,
  );
  assert.equal(
    authorizeReportWrite({
      orgType: "agency",
      orgRole: "owner",
      canManageOrg: true,
    }).ok,
    true,
  );

  const report: AgencyClientReport = {
    id: "rep1",
    agencyOrganizationId: AGENCY,
    clientOrganizationId: CLIENT_A,
    title: "Q1",
    sourceLabel: "self_reported",
    status: "draft",
    metrics: null,
  };
  assert.deepEqual([...allowedReportTransitions("draft")], ["published", "archived"]);
  const published = transitionReport(report, "published");
  assert.equal(published.ok, true);
  if (published.ok) {
    assert.equal(published.report.status, "published");
    assert.ok(published.report.exportedAt);
  }
  assert.equal(transitionReport(report, "draft").ok, false);

  assert.equal(assertReportBelongsToAgency(report, AGENCY).ok, true);
  assert.equal(assertReportBelongsToAgency(report, "other-agency").ok, false);
  assert.equal(mapReportRpcError("invalid_source"), "invalid_source");
  assert.equal(mapReportRpcError("link_inactive"), "link_inactive");
  assert.equal(mapReportRpcError("invalid_transition"), "invalid_transition");

  assert.equal(
    canAccessReport({
      report,
      agencyOrganizationId: AGENCY,
      authorizedClientIds: [CLIENT_A],
      role: "staff",
      linkActive: true,
      permissionRevoked: false,
    }),
    true,
  );
  assert.equal(
    canAccessReport({
      report,
      agencyOrganizationId: AGENCY,
      authorizedClientIds: [CLIENT_B],
      role: "staff",
      linkActive: true,
      permissionRevoked: false,
    }),
    false,
  );
  assert.equal(
    filterReportsForClients([report], new Set([CLIENT_B])).length,
    0,
  );
});

test("branding: validate colors/logo; preserve disclosure", () => {
  assert.equal(
    validateBrandingUpdate({ primaryColor: "red" }).ok,
    false,
  );
  assert.equal(
    validateBrandingUpdate({ logoStoragePath: "https://evil.example/logo.png" }).ok,
    false,
  );
  assert.equal(
    validateBrandingUpdate({ disclosureText: "No attribution" }).ok,
    false,
  );
  assert.equal(
    validateBrandingUpdate({ displayName: "" }).ok,
    true,
  );
  assert.equal(
    validateBrandingUpdate({ displayName: "x".repeat(161) }).ok,
    false,
  );
  const ok = validateBrandingUpdate({
    displayName: "Acme Agency",
    logoStoragePath: "agencies/agency-1/logo.png",
    primaryColor: "#1A2B3C",
    accentColor: "#3A4A5C",
    disclosureText: "Prepared by Growexa for Acme.",
    whiteLabelEnabled: true,
  });
  assert.equal(ok.ok, true);
  assert.equal(defaultBranding(AGENCY).whiteLabelEnabled, false);

  assert.equal(
    authorizeBrandingWrite({
      orgType: "business",
      orgRole: "owner",
      canManageOrg: true,
    }).ok,
    false,
  );
  assert.equal(
    authorizeBrandingWrite({
      orgType: "agency",
      orgRole: "member",
      canManageOrg: false,
    }).ok,
    false,
  );
  assert.equal(
    authorizeBrandingWrite({
      orgType: "agency",
      orgRole: "owner",
      canManageOrg: true,
    }).ok,
    true,
  );

  const branding: AgencyBranding = {
    agencyOrganizationId: AGENCY,
    displayName: "Acme",
    logoStoragePath: null,
    primaryColor: null,
    accentColor: null,
    disclosureText: "Prepared by Growexa for authorized client review.",
    whiteLabelEnabled: false,
  };
  assert.equal(assertBrandingBelongsToAgency(branding, AGENCY).ok, true);
  assert.equal(assertBrandingBelongsToAgency(branding, CLIENT_A).ok, false);

  assert.equal(mapBrandingRpcError("remote_logo_forbidden"), "remote_logo_forbidden");
  assert.equal(mapBrandingRpcError("disclosure_must_mention_growexa"), "disclosure_must_mention_growexa");
  assert.equal(mapBrandingRpcError("forbidden"), "forbidden");
});

test("quotas: atomic client/seat limits; revocation clears access", () => {
  let snap = defaultQuotaSnapshot(AGENCY, "starter");
  assert.equal(snap.clientsLimit, 3);
  for (let i = 0; i < 3; i++) {
    const r = reserveClientSlot(snap);
    assert.equal(r.allowed, true);
    if (r.allowed) snap = r.snapshot;
  }
  assert.equal(reserveClientSlot(snap).allowed, false);
  snap = releaseClientSlot(snap);
  assert.equal(reserveClientSlot(snap).allowed, true);

  let seats = defaultQuotaSnapshot(AGENCY, "starter");
  for (let i = 0; i < 3; i++) {
    const r = reserveSeatSlot(seats);
    assert.equal(r.allowed, true);
    if (r.allowed) seats = r.snapshot;
  }
  assert.equal(reserveSeatSlot(seats).allowed, false);
  assert.equal(accessAllowedAfterRevocation("2026-12-02T00:00:00.000Z"), false);
  assert.equal(accessAllowedAfterRevocation(null), true);
});

function nowIso() {
  return "2026-12-02T10:00:00.000Z";
}
