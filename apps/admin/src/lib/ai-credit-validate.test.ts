import assert from "node:assert/strict";
import { test } from "node:test";
import { AI_CREDIT_GRANT_MAX, validateAiCreditGrant } from "./ai-credit-validate";

const ORG = "11111111-1111-4111-8111-111111111111";

test("accepts valid manual grant", () => {
  const parsed = validateAiCreditGrant({
    organizationId: ORG,
    amount: "100",
    note: "pilot top-up",
  });
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.equal(parsed.value.organizationId, ORG);
  assert.equal(parsed.value.amount, 100);
  assert.equal(parsed.value.note, "pilot top-up");
});

test("rejects non-uuid org and non-positive amounts", () => {
  assert.equal(validateAiCreditGrant({ organizationId: "nope", amount: "1" }).ok, false);
  assert.equal(validateAiCreditGrant({ organizationId: ORG, amount: "0" }).ok, false);
  assert.equal(validateAiCreditGrant({ organizationId: ORG, amount: "1.5" }).ok, false);
  assert.equal(
    validateAiCreditGrant({ organizationId: ORG, amount: String(AI_CREDIT_GRANT_MAX + 1) }).ok,
    false,
  );
});

test("strips tags from note", () => {
  const parsed = validateAiCreditGrant({
    organizationId: ORG,
    amount: "10",
    note: "<script>x</script>safe",
  });
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.equal(parsed.value.note.includes("<"), false);
  assert.match(parsed.value.note, /safe/);
});
