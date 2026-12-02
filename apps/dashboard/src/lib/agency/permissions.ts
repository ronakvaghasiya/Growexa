import type { AgencyPermissionAction, AgencyTeamRole } from "./types";

/**
 * Client-scoped permission matrix — default deny.
 * Owner ⊃ manager ⊃ staff. Escalation only via explicit grant.
 */

const ROLE_RANK: Record<AgencyTeamRole, number> = {
  staff: 1,
  manager: 2,
  owner: 3,
};

const MATRIX: Record<AgencyTeamRole, readonly AgencyPermissionAction[]> = {
  owner: [
    "client:read",
    "client:write",
    "client:approve",
    "client:report",
    "client:assign",
    "team:invite",
    "team:remove",
    "settings:manage",
    "billing:view",
  ],
  manager: [
    "client:read",
    "client:write",
    "client:approve",
    "client:report",
    "client:assign",
    "team:invite",
  ],
  staff: ["client:read", "client:report", "client:assign"],
};

export function roleAtLeast(role: AgencyTeamRole, minimum: AgencyTeamRole): boolean {
  return ROLE_RANK[role] >= ROLE_RANK[minimum];
}

export function permissionsForRole(role: AgencyTeamRole): readonly AgencyPermissionAction[] {
  return MATRIX[role];
}

export function canPerform(input: {
  role: AgencyTeamRole | null;
  action: AgencyPermissionAction;
  linkActive: boolean;
  permissionRevoked: boolean;
}): boolean {
  if (!input.linkActive || input.permissionRevoked || !input.role) return false;
  return MATRIX[input.role].includes(input.action);
}

/** Privilege escalation guard — cannot grant a role above actor's own. */
export function canGrantRole(actorRole: AgencyTeamRole, targetRole: AgencyTeamRole): boolean {
  return ROLE_RANK[actorRole] >= ROLE_RANK[targetRole] && actorRole !== "staff";
}

export function assertNoPrivilegeEscalation(
  actorRole: AgencyTeamRole,
  targetRole: AgencyTeamRole,
): { ok: true } | { ok: false; error: "privilege_escalation" } {
  if (!canGrantRole(actorRole, targetRole)) {
    return { ok: false, error: "privilege_escalation" };
  }
  return { ok: true };
}
