import assert from "node:assert/strict";
import { test } from "node:test";
import {
  assertPlatformAdminRole,
  canAdmin,
  canChangeAdminRole,
  adminPermissionsFor,
} from "./admin-roles.ts";

test("default deny without role or MFA", () => {
  assert.equal(canAdmin(null, "admin:access"), false);
  assert.equal(canAdmin("super_admin", "admin:access", "aal1"), false);
});

test("support cannot manage roles or finance writes", () => {
  assert.equal(canAdmin("support", "admin:users:write"), true);
  assert.equal(canAdmin("support", "admin:roles:manage"), false);
  assert.equal(canAdmin("support", "admin:finance:write"), false);
});

test("moderation can moderate creators but not billing", () => {
  assert.equal(canAdmin("moderation", "admin:creators:moderate"), true);
  assert.equal(canAdmin("moderation", "admin:billing:write"), false);
});

test("finance cannot moderate or manage users", () => {
  assert.equal(canAdmin("finance", "admin:finance:read"), true);
  assert.equal(canAdmin("finance", "admin:users:write"), false);
  assert.equal(canAdmin("finance", "admin:creators:moderate"), false);
});

test("super_admin has full set with AAL2", () => {
  const perms = adminPermissionsFor("super_admin", "aal2");
  assert.ok(perms.includes("admin:settings:write"));
  assert.ok(perms.includes("admin:roles:manage"));
});

test("no self-escalation for role changes", () => {
  assert.equal(canChangeAdminRole("super_admin", "u1", "u1"), false);
  assert.equal(canChangeAdminRole("super_admin", "u2", "u1"), true);
  assert.equal(canChangeAdminRole("support", "u2", "u1"), false);
});

test("assertPlatformAdminRole rejects unknown", () => {
  assert.throws(() => assertPlatformAdminRole("platform_admin"), /invalid_admin_role/);
  assert.equal(assertPlatformAdminRole("finance"), "finance");
});
