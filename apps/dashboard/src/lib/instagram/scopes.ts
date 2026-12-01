/**
 * Approved Instagram scopes for Growexa (Instagram Login path).
 * Re-verify against Meta docs before expanding — see docs/META_APP_SETUP.md.
 */
export const APPROVED_IG_SCOPES = [
  "instagram_business_basic",
  "instagram_business_manage_messages",
] as const;

export type ApprovedIgScope = (typeof APPROVED_IG_SCOPES)[number];

export function scopesQueryParam(scopes: readonly string[] = APPROVED_IG_SCOPES): string {
  return scopes.join(",");
}

export function hasRequiredMessagingScopes(granted: readonly string[]): boolean {
  return APPROVED_IG_SCOPES.every((s) => granted.includes(s));
}
