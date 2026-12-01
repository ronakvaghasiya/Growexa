/** Least-privilege platform admin roles (SCRUM-131 / T-107). Default deny. */

export const PLATFORM_ADMIN_ROLES = [
  "super_admin",
  "support",
  "moderation",
  "finance",
] as const;

export type PlatformAdminRole = (typeof PLATFORM_ADMIN_ROLES)[number];

export type AdminPermission =
  | "admin:access"
  | "admin:sensitive"
  | "admin:users:read"
  | "admin:users:write"
  | "admin:orgs:read"
  | "admin:orgs:write"
  | "admin:creators:read"
  | "admin:creators:moderate"
  | "admin:brands:read"
  | "admin:brands:write"
  | "admin:agencies:read"
  | "admin:agencies:write"
  | "admin:media:read"
  | "admin:media:moderate"
  | "admin:verification:review"
  | "admin:billing:read"
  | "admin:billing:write"
  | "admin:finance:read"
  | "admin:finance:write"
  | "admin:campaigns:read"
  | "admin:campaigns:moderate"
  | "admin:support:read"
  | "admin:support:write"
  | "admin:cms:read"
  | "admin:cms:publish"
  | "admin:audit:read"
  | "admin:roles:manage"
  | "admin:settings:write"
  | "admin:automation:read"
  | "admin:automation:retry";

const ALL_ADMIN_PERMISSIONS: readonly AdminPermission[] = [
  "admin:access",
  "admin:sensitive",
  "admin:users:read",
  "admin:users:write",
  "admin:orgs:read",
  "admin:orgs:write",
  "admin:creators:read",
  "admin:creators:moderate",
  "admin:brands:read",
  "admin:brands:write",
  "admin:agencies:read",
  "admin:agencies:write",
  "admin:media:read",
  "admin:media:moderate",
  "admin:verification:review",
  "admin:billing:read",
  "admin:billing:write",
  "admin:finance:read",
  "admin:finance:write",
  "admin:campaigns:read",
  "admin:campaigns:moderate",
  "admin:support:read",
  "admin:support:write",
  "admin:cms:read",
  "admin:cms:publish",
  "admin:audit:read",
  "admin:roles:manage",
  "admin:settings:write",
  "admin:automation:read",
  "admin:automation:retry",
] as const;

const ROLE_MATRIX: Record<PlatformAdminRole, ReadonlySet<AdminPermission>> = {
  super_admin: new Set(ALL_ADMIN_PERMISSIONS),
  support: new Set([
    "admin:access",
    "admin:sensitive",
    "admin:users:read",
    "admin:users:write",
    "admin:orgs:read",
    "admin:orgs:write",
    "admin:agencies:read",
    "admin:agencies:write",
    "admin:brands:read",
    "admin:support:read",
    "admin:support:write",
    "admin:audit:read",
  ]),
  moderation: new Set([
    "admin:access",
    "admin:sensitive",
    "admin:users:read",
    "admin:orgs:read",
    "admin:creators:read",
    "admin:creators:moderate",
    "admin:brands:read",
    "admin:brands:write",
    "admin:agencies:read",
    "admin:media:read",
    "admin:media:moderate",
    "admin:verification:review",
    "admin:campaigns:read",
    "admin:campaigns:moderate",
    "admin:audit:read",
  ]),
  finance: new Set([
    "admin:access",
    "admin:sensitive",
    "admin:orgs:read",
    "admin:billing:read",
    "admin:billing:write",
    "admin:finance:read",
    "admin:finance:write",
    "admin:audit:read",
  ]),
};

export function isPlatformAdminRole(value: string): value is PlatformAdminRole {
  return (PLATFORM_ADMIN_ROLES as readonly string[]).includes(value);
}

/** Never accept client-claimed escalation — roles come from platform_admins only. */
export function assertPlatformAdminRole(value: string): PlatformAdminRole {
  if (!isPlatformAdminRole(value)) {
    throw new Error("invalid_admin_role");
  }
  return value;
}

export function canAdmin(
  role: PlatformAdminRole | null | undefined,
  permission: AdminPermission,
  mfaAal: "aal1" | "aal2" | null = "aal2",
): boolean {
  if (!role) return false;
  if (mfaAal !== "aal2") return false;
  return ROLE_MATRIX[role].has(permission);
}

export function adminPermissionsFor(
  role: PlatformAdminRole | null | undefined,
  mfaAal: "aal1" | "aal2" | null = "aal2",
): AdminPermission[] {
  return ALL_ADMIN_PERMISSIONS.filter((p) => canAdmin(role, p, mfaAal));
}

/** Self-promotion of platform admin role is never allowed from app code. */
export function canChangeAdminRole(actor: PlatformAdminRole | null, targetUserId: string, actorUserId: string): boolean {
  if (!actor || actor !== "super_admin") return false;
  if (targetUserId === actorUserId) return false;
  return true;
}
