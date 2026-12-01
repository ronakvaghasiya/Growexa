import assert from "node:assert/strict";
import test from "node:test";
import {
  applyDeletionRequest,
  assertSameTenant,
  attachProviderRevocation,
  completeDeletionRequest,
  createDeletionRequest,
} from "./deletion";

test("tenant-scoped deletion is idempotent; legal hold blocks complete", () => {
  const created = createDeletionRequest({
    organizationId: "org-1",
    subjectUserId: "user-1",
    requestedByUserId: "user-1",
    rawEvidence: "evidence-a",
  });
  assert.equal(created.ok, true);
  if (!created.ok) return;

  const again = createDeletionRequest({
    organizationId: "org-1",
    subjectUserId: "user-1",
    requestedByUserId: "user-1",
    rawEvidence: "evidence-a",
  });
  assert.equal(again.ok, true);
  if (!again.ok) return;

  const applied = applyDeletionRequest(created.request, {
    ...again.request,
    id: "other-id",
  });
  assert.equal(applied.id, created.request.id);

  const withRevoke = attachProviderRevocation(applied, "meta");
  assert.deepEqual(withRevoke.providerRevocations, ["meta"]);
  const done = completeDeletionRequest(withRevoke);
  assert.equal(done.ok, true);
  if (done.ok) {
    assert.equal(done.request.status, "completed");
    const idem = completeDeletionRequest(done.request);
    assert.equal(idem.ok, true);
  }

  assert.equal(assertSameTenant(applied, "org-2"), false);

  const held = createDeletionRequest({
    organizationId: "org-1",
    subjectUserId: "user-2",
    requestedByUserId: "admin",
    legalHold: true,
  });
  assert.equal(held.ok, true);
  if (!held.ok) return;
  const blocked = completeDeletionRequest(held.request);
  assert.equal(blocked.ok, false);
  if (!blocked.ok) assert.equal(blocked.errorCode, "legal_hold");
});
