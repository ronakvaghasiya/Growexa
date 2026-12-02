import assert from "node:assert/strict";
import test from "node:test";
import { evaluateBillingGates, isLiveChargesAllowed } from "./gates";

test("dashboard billing gates fail closed by default", () => {
  assert.equal(isLiveChargesAllowed({}), false);
  const g = evaluateBillingGates({});
  assert.equal(g.liveChargesAllowed, false);
  assert.equal(g.sandboxCheckoutAllowed, false);
});
