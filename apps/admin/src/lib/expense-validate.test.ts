import assert from "node:assert/strict";
import { test } from "node:test";
import { validateExpenseCreate } from "./expense-validate";

test("expense create validates amount currency date and kind", () => {
  assert.equal(
    validateExpenseCreate({
      category: "infra",
      description: "Supabase",
      amountPaise: "0",
      incurredOn: "2026-12-15",
      kind: "actual",
    }).ok,
    false,
  );

  const ok = validateExpenseCreate({
    category: "infra <b>x</b>",
    description: "Hosting",
    amountPaise: "199900",
    incurredOn: "2026-12-15",
    kind: "estimated",
    reference: "INV-redacted",
  });
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.value.category, "infra x");
    assert.equal(ok.value.amountPaise, 199900);
    assert.equal(ok.value.kind, "estimated");
  }
});
