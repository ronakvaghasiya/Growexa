import assert from "node:assert/strict";
import test from "node:test";
import { resetRateLimitBuckets, takeRateLimitToken } from "./rate-limit";

test("rate limit blocks after threshold", () => {
  resetRateLimitBuckets();
  const key = "t1";
  assert.equal(takeRateLimitToken(key, 2, 60_000, 1000).allowed, true);
  assert.equal(takeRateLimitToken(key, 2, 60_000, 1001).allowed, true);
  assert.equal(takeRateLimitToken(key, 2, 60_000, 1002).allowed, false);
  assert.equal(takeRateLimitToken(key, 2, 60_000, 70_000).allowed, true);
});
