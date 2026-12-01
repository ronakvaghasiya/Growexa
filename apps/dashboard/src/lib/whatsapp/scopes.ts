/**
 * Indicative WhatsApp Cloud API / Embedded Signup permissions.
 * Align with docs/WHATSAPP_SETUP.md after founder/Meta updates.
 */
export const APPROVED_WA_SCOPES = [
  "whatsapp_business_management",
  "whatsapp_business_messaging",
] as const;

export type ApprovedWaScope = (typeof APPROVED_WA_SCOPES)[number];

export function scopesQueryParam(scopes: readonly string[] = APPROVED_WA_SCOPES): string {
  return scopes.join(",");
}

export function hasRequiredMessagingScopes(scopes: readonly string[]): boolean {
  return APPROVED_WA_SCOPES.every((s) => scopes.includes(s));
}
