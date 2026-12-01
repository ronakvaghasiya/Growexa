import assert from "node:assert/strict";
import test from "node:test";
import { disconnectInstagramAccount, disableRulesForAccount } from "./disconnect";
import { encryptAccessToken } from "./tokens";

const KEY = "e".repeat(64);

test("disconnect idempotent; token deletion; rules disabled", () => {
  const env = { IG_TOKEN_ENCRYPTION_KEY: KEY };
  const account = {
    organizationId: "org",
    igUserId: "ig1",
    status: "connected" as const,
    scopes: ["instagram_business_basic"],
    encrypted: encryptAccessToken("secret-token", env),
    expiresAt: Date.now() + 1000,
    refreshLockUntil: null,
  };
  const rules = [
    {
      id: "r1",
      organizationId: "org",
      igAccountId: "ig1",
      name: "r",
      triggerType: "keyword_dm" as const,
      keywords: ["x"],
      conditions: {},
      templateId: null,
      replyBody: "hi",
      priority: 1,
      enabled: true,
    },
  ];

  const once = disconnectInstagramAccount({ account, rules, pendingSendIds: ["p1"] });
  assert.equal(once.tokenDeleted, true);
  assert.equal(once.account.encrypted, null);
  assert.equal(once.pendingSendsStopped, true);
  assert.ok(once.disabledRuleIds.includes("r1"));
  assert.equal(JSON.stringify(once).includes("secret-token"), false);

  const twice = disconnectInstagramAccount({ account: once.account, rules });
  assert.equal(twice.account.status, "disconnected");
  assert.equal(twice.tokenDeleted, true);

  const disabled = disableRulesForAccount(rules, "org", "ig1");
  assert.equal(disabled[0]?.enabled, false);
});
