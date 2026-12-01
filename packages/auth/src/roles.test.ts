import assert from "node:assert/strict";
import { test } from "node:test";
import { SELF_SERVE_ROLES, assertSelfServeRole, isSelfServeRole } from "./roles.ts";

test("platform_admin is not self-serve", () => {
  assert.equal(isSelfServeRole("platform_admin"), false);
  assert.throws(() => assertSelfServeRole("platform_admin"), /invalid_role/);
  assert.throws(() => assertSelfServeRole("super_admin"), /invalid_role/);
});

test("all self-serve roles accepted", () => {
  for (const role of SELF_SERVE_ROLES) {
    assert.equal(assertSelfServeRole(role), role);
  }
});
