import assert from "node:assert/strict";
import { test } from "node:test";
import { assertSelfServeRole, isSelfServeRole } from "./roles.ts";

test("platform_admin is not self-serve", () => {
  assert.equal(isSelfServeRole("platform_admin"), false);
  assert.throws(() => assertSelfServeRole("platform_admin"), /invalid_role/);
});

test("agency is self-serve", () => {
  assert.equal(assertSelfServeRole("agency"), "agency");
});
