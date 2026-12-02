import assert from "node:assert/strict";
import { test } from "node:test";
import { canAdmin } from "@growexa/auth";

test("support role cannot touch finance controls", () => {
  assert.equal(canAdmin("support", "admin:finance:write", "aal2"), false);
  assert.equal(canAdmin("finance", "admin:finance:write", "aal2"), true);
});

test("finance still requires MFA AAL2", () => {
  assert.equal(canAdmin("finance", "admin:finance:write", "aal1"), false);
  assert.equal(canAdmin("finance", "admin:access", "aal1"), false);
});

test("moderation cannot write billing or users", () => {
  assert.equal(canAdmin("moderation", "admin:billing:write", "aal2"), false);
  assert.equal(canAdmin("moderation", "admin:users:write", "aal2"), false);
});
