import assert from "node:assert/strict";
import test from "node:test";
import { evaluateWhatsAppGates, isWhatsAppLiveSendAllowed } from "./gates";

const KEY = "a".repeat(64);

test("WA live send fail-closed without WABA + review", () => {
  assert.equal(isWhatsAppLiveSendAllowed({}), false);
  assert.equal(
    isWhatsAppLiveSendAllowed({
      META_APP_ID: "id",
      META_APP_SECRET: "secret",
      IG_TOKEN_ENCRYPTION_KEY: KEY,
      META_APP_REVIEW_STATUS: "approved",
    }),
    false,
  );
  assert.equal(
    isWhatsAppLiveSendAllowed({
      META_APP_ID: "id",
      META_APP_SECRET: "secret",
      WA_TOKEN_ENCRYPTION_KEY: KEY,
      META_APP_REVIEW_STATUS: "approved",
      WA_PHONE_NUMBER_ID: "pn",
      WA_BUSINESS_ACCOUNT_ID: "waba",
      WA_ACCESS_TOKEN: "tok",
    }),
    true,
  );
});

test("evaluateWhatsAppGates lists WABA reasons", () => {
  const g = evaluateWhatsAppGates({});
  assert.equal(g.liveSendAllowed, false);
  assert.equal(g.wabaConfigured, false);
  assert.ok(g.reasons.some((r) => /WABA|WA_PHONE/i.test(r)));
});
