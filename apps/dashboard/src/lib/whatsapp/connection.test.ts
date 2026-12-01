import assert from "node:assert/strict";
import test from "node:test";
import {
  registerSandboxAccount,
  sanitizeOAuthRedirect,
  startWhatsAppOAuth,
  validateOAuthCallback,
  verifyAccountOwnership,
} from "./connection";
import { disconnectWhatsAppAccount } from "./disconnect";
import { assertTokenUsable } from "./tokens";

const KEY = "d".repeat(64);

test("OAuth gated until review; sandbox connect + disconnect + ownership", () => {
  assert.equal(sanitizeOAuthRedirect("https://evil.test"), "/app/settings/connected-accounts");

  const gated = startWhatsAppOAuth(
    { organizationId: "org", actorUserId: "u", appOrigin: "http://localhost:3001" },
    { META_APP_ID: "id", META_APP_SECRET: "s", WA_TOKEN_ENCRYPTION_KEY: KEY },
  );
  assert.equal(gated.ok, false);

  const started = startWhatsAppOAuth(
    { organizationId: "org", actorUserId: "u", appOrigin: "http://localhost:3001" },
    {
      META_APP_ID: "id",
      META_APP_SECRET: "s",
      WA_TOKEN_ENCRYPTION_KEY: KEY,
      META_APP_REVIEW_STATUS: "approved",
    },
  );
  assert.equal(started.ok, true);
  if (!started.ok) return;

  const replay = validateOAuthCallback({
    state: started.state,
    code: "code",
    error: null,
    stored: { ...started.record, consumedAt: Date.now() },
  });
  assert.equal(replay.ok, false);

  const sandbox = registerSandboxAccount(
    { organizationId: "org", phoneNumberId: "pn1", wabaId: "w1" },
    { WA_TOKEN_ENCRYPTION_KEY: KEY },
  );
  assert.equal(sandbox.ok, true);
  if (!sandbox.ok) return;

  const usable = assertTokenUsable(sandbox.account, { WA_TOKEN_ENCRYPTION_KEY: KEY });
  assert.equal(usable.ok, true);

  assert.equal(
    verifyAccountOwnership({
      claimedOrgId: "org",
      accountOrgId: "org",
      phoneNumberId: "pn1",
      expectedPhoneNumberId: "pn1",
    }).ok,
    true,
  );
  assert.equal(
    verifyAccountOwnership({
      claimedOrgId: "org",
      accountOrgId: "other",
      phoneNumberId: "pn1",
      expectedPhoneNumberId: "pn1",
    }).ok,
    false,
  );

  const disc = disconnectWhatsAppAccount({ account: sandbox.account });
  assert.equal(disc.account.status, "disconnected");
  assert.equal(disc.tokenDeleted, true);
  assert.equal(disc.botSuspended, true);
});
