import assert from "node:assert/strict";
import test from "node:test";
import {
  assertTokenUsable,
  encryptAccessToken,
  isTokenExpired,
  refreshLongLivedToken,
  type IgAccountTokenState,
} from "./tokens";

const KEY = "c".repeat(64);
const env = {
  META_APP_ID: "app",
  META_APP_SECRET: "secret",
  IG_TOKEN_ENCRYPTION_KEY: KEY,
  META_APP_REVIEW_STATUS: "pending",
};

function account(overrides: Partial<IgAccountTokenState> = {}): IgAccountTokenState {
  const encrypted = encryptAccessToken("plain-token-value", env);
  return {
    organizationId: "org",
    igUserId: "ig1",
    status: "connected",
    scopes: ["instagram_business_basic", "instagram_business_manage_messages"],
    encrypted,
    expiresAt: Date.now() + 3_600_000,
    refreshLockUntil: null,
    ...overrides,
  };
}

test("encrypt/decrypt roundtrip usable; expired disables sends", () => {
  const ok = assertTokenUsable(account(), env);
  assert.equal(ok.ok, true);

  const expired = assertTokenUsable(account({ expiresAt: Date.now() - 1000 }), env);
  assert.equal(expired.ok, false);
  if (!expired.ok) assert.equal(expired.errorCode, "token_expired");
});

test("isTokenExpired skew", () => {
  assert.equal(isTokenExpired(null), true);
  assert.equal(isTokenExpired(Date.now() + 120_000, Date.now(), 60_000), false);
});

test("refresh concurrency lock", async () => {
  const now = Date.now();
  const locked = await refreshLongLivedToken(account({ refreshLockUntil: now + 10_000 }), {
    env,
    now,
  });
  assert.equal(locked.ok, false);
  if (!locked.ok) assert.equal(locked.errorCode, "refresh_in_progress");

  const refreshed = await refreshLongLivedToken(account(), { env, now });
  assert.equal(refreshed.ok, true);
});

test("no token leakage in public errors", () => {
  const r = assertTokenUsable(account({ encrypted: null }), env);
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(JSON.stringify(r).includes("plain-token"), false);
});
