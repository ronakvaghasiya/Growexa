import assert from "node:assert/strict";
import { test } from "node:test";
import { hasAdminMfaAssurance } from "./mfa.ts";

test("only aal2 satisfies admin MFA", () => {
  assert.equal(hasAdminMfaAssurance("aal2"), true);
  assert.equal(hasAdminMfaAssurance("aal1"), false);
  assert.equal(hasAdminMfaAssurance(null), false);
});
