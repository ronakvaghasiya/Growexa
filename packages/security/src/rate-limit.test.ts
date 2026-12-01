import assert from "node:assert/strict";
import test from "node:test";
import {
  rateLimitHeaders,
  rateLimitKey,
  rateLimitedJsonResponse,
  resetRateLimitBuckets,
  takeRateLimitToken,
} from "./rate-limit";

test("rate limit blocks after threshold and resets", () => {
  resetRateLimitBuckets();
  const key = rateLimitKey({ scope: "ingest", organizationId: "org1", ip: "1.1.1.1" });
  assert.equal(takeRateLimitToken(key, 2, 60_000, 1000).allowed, true);
  assert.equal(takeRateLimitToken(key, 2, 60_000, 1001).allowed, true);
  const blocked = takeRateLimitToken(key, 2, 60_000, 1002);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSec >= 1);
  assert.equal(rateLimitHeaders(blocked)["Retry-After"], String(blocked.retryAfterSec));
  assert.equal(takeRateLimitToken(key, 2, 60_000, 70_000).allowed, true);
});

test("tenant keys do not collide", () => {
  resetRateLimitBuckets();
  const a = rateLimitKey({ scope: "api", organizationId: "a", ip: "9.9.9.9" });
  const b = rateLimitKey({ scope: "api", organizationId: "b", ip: "9.9.9.9" });
  assert.equal(takeRateLimitToken(a, 1, 60_000, 1).allowed, true);
  assert.equal(takeRateLimitToken(a, 1, 60_000, 2).allowed, false);
  assert.equal(takeRateLimitToken(b, 1, 60_000, 2).allowed, true);
});

test("429 response includes retry hint", async () => {
  resetRateLimitBuckets();
  const result = takeRateLimitToken("x", 1, 60_000, 1);
  takeRateLimitToken("x", 1, 60_000, 2);
  const denied = takeRateLimitToken("x", 1, 60_000, 3);
  const res = rateLimitedJsonResponse(denied);
  assert.equal(res.status, 429);
  assert.ok(res.headers.get("Retry-After"));
  const body = (await res.json()) as { error: string };
  assert.equal(body.error, "rate_limited");
  assert.equal(result.allowed, true);
});
