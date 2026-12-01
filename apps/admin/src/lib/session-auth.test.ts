import assert from "node:assert/strict";
import { test } from "node:test";
import { canAdmin, canChangeAdminRole } from "@growexa/auth";

test("non-admin cannot access admin permissions", () => {
  assert.equal(canAdmin(null, "admin:access", "aal2"), false);
});

test("sensitive admin actions require AAL2", () => {
  assert.equal(canAdmin("super_admin", "admin:sensitive", "aal1"), false);
  assert.equal(canAdmin("super_admin", "admin:users:write", "aal2"), true);
});

test("no self-promotion path for role changes", () => {
  assert.equal(canChangeAdminRole("super_admin", "self", "self"), false);
});
