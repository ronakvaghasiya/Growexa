import assert from "node:assert/strict";
import test from "node:test";
import {
  applyDeletionRequest,
  assertSameTenant,
  attachProviderRevocation,
  completeDeletionRequest,
  createDeletionRequest,
} from "./account-deletion";

test("deletion workflow: tenant scope, idempotent complete, audit revoke", () => {
  const first = createDeletionRequest({
    organizationId: "org-a",
    subjectUserId: "u1",
    requestedByUserId: "u1",
    rawEvidence: "req-1",
  });
  assert.equal(first.ok, true);
  if (!first.ok) return;

  const second = createDeletionRequest({
    organizationId: "org-a",
    subjectUserId: "u1",
    requestedByUserId: "u1",
    rawEvidence: "req-1",
  });
  assert.equal(second.ok, true);
  if (!second.ok) return;

  const applied = applyDeletionRequest(first.request, second.request);
  assert.equal(applied.requestHash, first.request.requestHash);
  assert.equal(assertSameTenant(applied, "org-a"), true);
  assert.equal(assertSameTenant(applied, "org-b"), false);

  const revoked = attachProviderRevocation(
    attachProviderRevocation(applied, "meta"),
    "meta",
  );
  assert.deepEqual(revoked.providerRevocations, ["meta"]);

  const done = completeDeletionRequest(revoked);
  assert.equal(done.ok, true);
  if (!done.ok) return;
  const again = completeDeletionRequest(done.request);
  assert.equal(again.ok, true);
});
