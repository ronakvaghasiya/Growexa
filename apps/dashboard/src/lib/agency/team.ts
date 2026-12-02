import { assertNoPrivilegeEscalation } from "./permissions";
import type { AgencyTeamRole } from "./types";

export type MembershipAuditEntry = {
  agencyOrganizationId: string;
  actorUserId: string;
  subjectUserId: string | null;
  subjectEmail: string | null;
  action: "invite" | "accept" | "remove" | "role_change" | "revoke_invite";
  fromRole: AgencyTeamRole | null;
  toRole: AgencyTeamRole | null;
  at: string;
};

export function buildMembershipAudit(input: {
  agencyOrganizationId: string;
  actorUserId: string;
  subjectUserId?: string | null;
  subjectEmail?: string | null;
  action: MembershipAuditEntry["action"];
  fromRole?: AgencyTeamRole | null;
  toRole?: AgencyTeamRole | null;
  at: string;
}): MembershipAuditEntry {
  return {
    agencyOrganizationId: input.agencyOrganizationId,
    actorUserId: input.actorUserId,
    subjectUserId: input.subjectUserId ?? null,
    subjectEmail: input.subjectEmail ?? null,
    action: input.action,
    fromRole: input.fromRole ?? null,
    toRole: input.toRole ?? null,
    at: input.at,
  };
}

export function canRemoveMember(input: {
  actorRole: AgencyTeamRole;
  targetRole: AgencyTeamRole;
  actorUserId: string;
  targetUserId: string;
}): { ok: true } | { ok: false; error: string } {
  if (input.actorUserId === input.targetUserId) {
    return { ok: false, error: "cannot_remove_self" };
  }
  const grant = assertNoPrivilegeEscalation(input.actorRole, input.targetRole);
  if (!grant.ok) return grant;
  return { ok: true };
}
