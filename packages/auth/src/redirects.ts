/**
 * Safe post-auth redirect: same-origin relative path only.
 * Rejects protocol-relative (//), absolute URLs, and empty/whitespace.
 */
export function safeRedirectPath(
  candidate: string | null | undefined,
  fallback = "/app",
): string {
  if (!candidate) return fallback;
  const trimmed = candidate.trim();
  if (!trimmed.startsWith("/")) return fallback;
  if (trimmed.startsWith("//")) return fallback;
  if (trimmed.includes("://")) return fallback;
  if (trimmed.includes("\\")) return fallback;
  return trimmed;
}
