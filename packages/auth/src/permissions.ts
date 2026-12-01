import type { OrgMemberRole, PlatformRole, SelfServeRole } from "./roles";

export type Permission =
  | "leads:read"
  | "leads:write"
  | "leads:delete"
  | "campaigns:read"
  | "campaigns:write"
  | "studio:read"
  | "studio:generate"
  | "org:manage"
  | "members:manage"
  | "admin:access"
  | "admin:sensitive";

export type Principal =
  | { kind: "anonymous" }
  | { kind: "user"; orgRole: OrgMemberRole | null; selfServeRole: SelfServeRole | null; platformRole: PlatformRole | null; emailVerified: boolean; mfaAal: "aal1" | "aal2" | null };

const ORG_MATRIX: Record<OrgMemberRole, ReadonlySet<Permission>> = {
  owner: new Set([
    "leads:read",
    "leads:write",
    "leads:delete",
    "campaigns:read",
    "campaigns:write",
    "studio:read",
    "studio:generate",
    "org:manage",
    "members:manage",
  ]),
  admin: new Set([
    "leads:read",
    "leads:write",
    "leads:delete",
    "campaigns:read",
    "campaigns:write",
    "studio:read",
    "studio:generate",
    "org:manage",
    "members:manage",
  ]),
  member: new Set([
    "leads:read",
    "leads:write",
    "campaigns:read",
    "campaigns:write",
    "studio:read",
    "studio:generate",
  ]),
};

/** Default deny. No client-supplied role escalation — principal is server-derived only. */
export function can(principal: Principal, permission: Permission): boolean {
  if (principal.kind === "anonymous") return false;

  if (permission === "admin:access" || permission === "admin:sensitive") {
    if (principal.platformRole !== "platform_admin") return false;
    if (permission === "admin:sensitive") return principal.mfaAal === "aal2";
    return principal.mfaAal === "aal2";
  }

  if (!principal.emailVerified) return false;
  if (!principal.orgRole) return false;
  return ORG_MATRIX[principal.orgRole].has(permission);
}

export function permissionsFor(principal: Principal): Permission[] {
  const all: Permission[] = [
    "leads:read",
    "leads:write",
    "leads:delete",
    "campaigns:read",
    "campaigns:write",
    "studio:read",
    "studio:generate",
    "org:manage",
    "members:manage",
    "admin:access",
    "admin:sensitive",
  ];
  return all.filter((p) => can(principal, p));
}
