import assert from "node:assert/strict";
import { test } from "node:test";
import { validateSettlementNote } from "./settlement-note-validate";

const ORG = "11111111-1111-4111-8111-111111111111";

test("rejects empty note and missing refs", () => {
  assert.equal(validateSettlementNote({ note: "" }).ok, false);
  assert.equal(validateSettlementNote({ note: "ops" }).ok, false);
});

test("forces estimated when provider off", () => {
  const parsed = validateSettlementNote(
    { note: "Bank transfer queued offline", organizationId: ORG, kind: "manual" },
    { forceEstimated: true },
  );
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.equal(parsed.value.kind, "estimated");
  assert.equal(parsed.value.organizationId, ORG);
});

test("allows manual only when forceEstimated false", () => {
  const parsed = validateSettlementNote(
    { note: "Reconciled offline", organizationId: ORG, kind: "manual", amountMinor: "0" },
    { forceEstimated: false },
  );
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.equal(parsed.value.kind, "manual");
  assert.equal(parsed.value.amountMinor, 0);
});

test("rejects invalid uuids and negative amounts", () => {
  assert.equal(
    validateSettlementNote({ note: "x", organizationId: "not-a-uuid" }).ok,
    false,
  );
  assert.equal(
    validateSettlementNote({ note: "x", organizationId: ORG, amountMinor: "-1" }).ok,
    false,
  );
});
