type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  resetAt: number;
  limit: number;
  retryAfterSec: number;
};

/**
 * Simple in-process fixed-window limiter (sandbox / single-node).
 * Key should include tenant and/or IP to avoid cross-tenant bypass.
 */
export function takeRateLimitToken(
  key: string,
  limit: number,
  windowMs = 60_000,
  now = Date.now(),
): RateLimitResult {
  const safeLimit = Math.max(1, Math.floor(limit));
  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    const resetAt = now + windowMs;
    buckets.set(key, { count: 1, resetAt });
    return {
      allowed: true,
      remaining: Math.max(0, safeLimit - 1),
      resetAt,
      limit: safeLimit,
      retryAfterSec: 0,
    };
  }
  if (existing.count >= safeLimit) {
    return {
      allowed: false,
      remaining: 0,
      resetAt: existing.resetAt,
      limit: safeLimit,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }
  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, safeLimit - existing.count),
    resetAt: existing.resetAt,
    limit: safeLimit,
    retryAfterSec: 0,
  };
}

/** Compose tenant/user/IP aware keys — never share bare IP across tenants as sole identity. */
export function rateLimitKey(parts: {
  scope: string;
  organizationId?: string | null;
  userId?: string | null;
  ip?: string | null;
  credentialId?: string | null;
}): string {
  return [
    parts.scope,
    parts.organizationId ?? "-",
    parts.userId ?? "-",
    parts.credentialId ?? "-",
    parts.ip ?? "-",
  ].join(":");
}

export function rateLimitHeaders(result: RateLimitResult): Record<string, string> {
  const headers: Record<string, string> = {
    "X-RateLimit-Limit": String(result.limit),
    "X-RateLimit-Remaining": String(result.remaining),
    "X-RateLimit-Reset": String(Math.ceil(result.resetAt / 1000)),
  };
  if (!result.allowed) {
    headers["Retry-After"] = String(result.retryAfterSec);
  }
  return headers;
}

export function rateLimitedJsonResponse(
  result: RateLimitResult,
  body: Record<string, unknown> = { ok: false, error: "rate_limited" },
): Response {
  return Response.json(body, {
    status: 429,
    headers: rateLimitHeaders(result),
  });
}

/** Test helper */
export function resetRateLimitBuckets() {
  buckets.clear();
}
