export const SELF_SERVE_ROLES = ["creator", "brand", "agency", "business"] as const;
export type SelfServeRole = (typeof SELF_SERVE_ROLES)[number];

export const ORG_MEMBER_ROLES = ["owner", "admin", "member"] as const;
export type OrgMemberRole = (typeof ORG_MEMBER_ROLES)[number];

export const PLATFORM_ADMIN_ROLE = "platform_admin" as const;
export type PlatformRole = typeof PLATFORM_ADMIN_ROLE;

export type AppRole = SelfServeRole | PlatformRole;

export function isSelfServeRole(value: string): value is SelfServeRole {
  return (SELF_SERVE_ROLES as readonly string[]).includes(value);
}

export function isOrgMemberRole(value: string): value is OrgMemberRole {
  return (ORG_MEMBER_ROLES as readonly string[]).includes(value);
}

/** Client must never be allowed to claim platform admin during onboarding. */
export function assertSelfServeRole(value: string): SelfServeRole {
  if (!isSelfServeRole(value)) {
    throw new Error("invalid_role");
  }
  return value;
}
