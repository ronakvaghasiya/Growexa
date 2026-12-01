import assert from "node:assert/strict";
import test from "node:test";
import { applyDeletion, completeDeletion, parseDeletionSignedRequest } from "./deletion";
import { signMetaPayload } from "./signed-request";

test("deletion signed request validate + idempotent complete", () => {
  const secret = "app-secret";
  const signed = signMetaPayload({ user_id: "ig-user-1", algorithm: "HMAC-SHA256" }, secret);

  const bad = parseDeletionSignedRequest("nope.payload", secret);
  assert.equal(bad.ok, false);

  const parsed = parseDeletionSignedRequest(signed, secret);
  assert.equal(parsed.ok, true);
  if (!parsed.ok) throw new Error("expected ok");

  const first = applyDeletion(null, parsed, "org");
  assert.equal(first.status, "received");
  assert.equal(first.igUserId, "ig-user-1");

  const again = applyDeletion(first, parsed, "org");
  assert.equal(again.confirmationCode, first.confirmationCode);

  const done = completeDeletion(first, { retentionException: null });
  assert.equal(done.status, "completed");
  assert.ok(done.completedAt);
  assert.equal(JSON.stringify(done).toLowerCase().includes("access_token"), false);
});
