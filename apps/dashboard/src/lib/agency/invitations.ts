import { createHash, randomBytes } from "node:crypto";
import type { OrgMemberRole, SelfServeRole } from "@growexa/auth";
import { assertNoPrivilegeEscalation } from "./permissions";
import type { AgencyInvitationStatus, AgencyTeamInvitation, AgencyTeamRole } from "./types";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateInvitationCreate(input: {
  email: string;
  teamRole: AgencyTeamRole;
  expiresAt: string;
  now: string;
}): { ok: true } | { ok: false; error: string } {
  const email = input.email.trim().toLowerCase();
  if (!EMAIL_RE.test(email) || email.length > 320) {
    return { ok: false, error: "invalid_email" };
  }
  if (!["owner", "manager", "staff"].includes(input.teamRole)) {
    return { ok: false, error: "invalid_role" };
  }
  const expires = Date.parse(input.expiresAt);
  const now = Date.parse(input.now);
  if (!Number.isFinite(expires) || !Number.isFinite(now) || expires <= now) {
    return { ok: false, error: "invalid_expiry" };
  }
  return { ok: true };
}

/** Server-side gate — agency workspace + owner/admin only. */
export function authorizeTeamInviteMutation(input: {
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

/** Org admin maps to agency manager for grant rank; org owner → agency owner. */
export function actorTeamRoleForOrgRole(
  orgRole: OrgMemberRole | string,
): AgencyTeamRole {
  return orgRole === "owner" ? "owner" : "manager";
}

export function assertCanInviteRole(input: {
  orgRole: OrgMemberRole | string;
  teamRole: AgencyTeamRole;
}): { ok: true } | { ok: false; error: "privilege_escalation" } {
  return assertNoPrivilegeEscalation(
    actorTeamRoleForOrgRole(input.orgRole),
    input.teamRole,
  );
}

/** Cross-tenant denial — never mutate another agency's invite from client payload alone. */
export function assertInviteBelongsToAgency(
  invite: Pick<AgencyTeamInvitation, "agencyOrganizationId">,
  agencyOrganizationId: string,
): { ok: true } | { ok: false; error: "forbidden" } {
  if (invite.agencyOrganizationId !== agencyOrganizationId) {
    return { ok: false, error: "forbidden" };
  }
  return { ok: true };
}

export function revokeInvitation(invite: AgencyTeamInvitation): AgencyTeamInvitation {
  return {
    ...invite,
    status: "revoked",
  };
}

export function detectDuplicatePendingInvite(
  invites: AgencyTeamInvitation[],
  agencyOrganizationId: string,
  email: string,
  now: string,
): boolean {
  const normalized = email.trim().toLowerCase();
  const nowMs = Date.parse(now);
  return invites.some(
    (i) =>
      i.agencyOrganizationId === agencyOrganizationId &&
      i.email.trim().toLowerCase() === normalized &&
      i.status === "pending" &&
      !i.acceptedAt &&
      Date.parse(i.expiresAt) > nowMs,
  );
}

/** Single-use invite token — store only the SHA-256 hex hash (64 chars). */
export function createInvitationToken(): { token: string; tokenHash: string } {
  const token = randomBytes(32).toString("hex");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  return { token, tokenHash };
}

export function hashInvitationToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function invitationUsable(
  invite: AgencyTeamInvitation,
  now: string,
): { ok: true } | { ok: false; error: string } {
  if (invite.status !== "pending") {
    return { ok: false, error: "invitation_not_pending" };
  }
  if (invite.acceptedAt) {
    return { ok: false, error: "invitation_already_used" };
  }
  if (Date.parse(invite.expiresAt) <= Date.parse(now)) {
    return { ok: false, error: "invitation_expired" };
  }
  return { ok: true };
}

/** Single-use: accepting a used invite fails. */
export function acceptInvitation(
  invite: AgencyTeamInvitation,
  now: string,
):
  | { ok: true; invite: AgencyTeamInvitation }
  | { ok: false; error: string } {
  const usable = invitationUsable(invite, now);
  if (!usable.ok) return usable;
  return {
    ok: true,
    invite: {
      ...invite,
      status: "accepted" as AgencyInvitationStatus,
      acceptedAt: now,
    },
  };
}

export function defaultInvitationExpiry(now: Date, days = 7): string {
  const d = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
  return d.toISOString();
}

/** Agency team role → org membership role for accept/redeem. */
export function orgRoleForTeamRole(
  teamRole: AgencyTeamRole,
): "owner" | "admin" | "member" {
  if (teamRole === "owner") return "owner";
  if (teamRole === "manager") return "admin";
  return "member";
}

/** Short-lived cookie for one-time redeem path after invite create (SMTP pending). */
export const INVITE_FLASH_COOKIE = "gx_agency_invite_redeem";

/** Relative redeem path — token is one-time; never store plaintext after display. */
export function buildInviteRedeemPath(token: string): string {
  return `/invite/agency?token=${encodeURIComponent(token)}`;
}

export function validateInviteToken(token: string): { ok: true } | { ok: false; error: string } {
  const t = token.trim();
  if (!t || t.length < 32 || t.length > 128 || !/^[a-f0-9]+$/i.test(t)) {
    return { ok: false, error: "invalid_token" };
  }
  return { ok: true };
}
