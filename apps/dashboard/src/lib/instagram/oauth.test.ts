import assert from "node:assert/strict";
import test from "node:test";
import {
  sanitizeOAuthRedirect,
  startInstagramOAuth,
  validateOAuthCallback,
  exchangeOAuthCode,
} from "./oauth";

const KEY = "b".repeat(64);
const envReady = {
  META_APP_ID: "app",
  META_APP_SECRET: "secret",
  IG_TOKEN_ENCRYPTION_KEY: KEY,
  META_WEBHOOK_VERIFY_TOKEN: "verify",
  META_APP_REVIEW_STATUS: "approved" as const,
};

test("sanitize oauth redirect rejects open redirects", () => {
  assert.equal(sanitizeOAuthRedirect("https://evil.test"), "/app/settings/connected-accounts");
  assert.equal(sanitizeOAuthRedirect("//evil"), "/app/settings/connected-accounts");
  assert.equal(sanitizeOAuthRedirect("/app/automation"), "/app/automation");
});

test("start oauth gated when review pending", () => {
  const r = startInstagramOAuth(
    { organizationId: "org", actorUserId: "u", appOrigin: "http://localhost:3001" },
    { ...envReady, META_APP_REVIEW_STATUS: "pending" },
  );
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(r.errorCode, "app_review_pending");
});

test("start oauth + callback state validation", () => {
  const start = startInstagramOAuth(
    { organizationId: "org", actorUserId: "u", appOrigin: "http://localhost:3001" },
    envReady,
  );
  assert.equal(start.ok, true);
  if (!start.ok || !start.record) throw new Error("expected record");

  const bad = validateOAuthCallback({
    state: "wrong",
    code: "code",
    error: null,
    stored: start.record,
  });
  assert.equal(bad.ok, false);

  const good = validateOAuthCallback({
    state: start.state,
    code: "authcode",
    error: null,
    stored: start.record,
  });
  assert.equal(good.ok, true);

  const replay = validateOAuthCallback({
    state: start.state,
    code: "authcode",
    error: null,
    stored: { ...start.record, consumedAt: Date.now() },
  });
  assert.equal(replay.ok, false);
});

test("exchange oauth code sandbox dry-run", async () => {
  const r = await exchangeOAuthCode(
    { code: "x", redirectUri: "http://localhost:3001/api/instagram/oauth/callback" },
    { env: envReady, dryRun: true },
  );
  assert.equal(r.ok, true);
  if (r.ok) assert.ok(r.accessToken.startsWith("sandbox_"));
});
