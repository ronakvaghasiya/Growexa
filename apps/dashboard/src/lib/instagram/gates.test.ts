import assert from "node:assert/strict";
import test from "node:test";
import { evaluateMetaGates, isInstagramLiveSendAllowed } from "./gates";

const KEY = "a".repeat(64);

test("live send fail-closed without credentials and review", () => {
  assert.equal(isInstagramLiveSendAllowed({}), false);
  assert.equal(
    isInstagramLiveSendAllowed({
      META_APP_ID: "id",
      META_APP_SECRET: "secret",
      IG_TOKEN_ENCRYPTION_KEY: KEY,
      META_APP_REVIEW_STATUS: "pending",
    }),
    false,
  );
  assert.equal(
    isInstagramLiveSendAllowed({
      META_APP_ID: "id",
      META_APP_SECRET: "secret",
      IG_TOKEN_ENCRYPTION_KEY: KEY,
      META_APP_REVIEW_STATUS: "approved",
    }),
    true,
  );
});

test("evaluateMetaGates lists reasons", () => {
  const g = evaluateMetaGates({});
  assert.equal(g.liveSendAllowed, false);
  assert.ok(g.reasons.length >= 3);
});
