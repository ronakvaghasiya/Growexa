import assert from "node:assert/strict";
import { test } from "node:test";
import { can, permissionsFor, type Principal } from "./permissions.ts";

const memberVerified: Principal = {
  kind: "user",
  orgRole: "member",
  selfServeRole: "agency",
  platformRole: null,
  emailVerified: true,
  mfaAal: "aal1",
};

test("anonymous is default-deny", () => {
  assert.equal(can({ kind: "anonymous" }, "leads:read"), false);
});

test("unverified user cannot access org permissions", () => {
  assert.equal(
    can({ ...memberVerified, emailVerified: false }, "leads:read"),
    false,
  );
});

test("member can read/write leads but not delete or manage org", () => {
  assert.equal(can(memberVerified, "leads:read"), true);
  assert.equal(can(memberVerified, "leads:write"), true);
  assert.equal(can(memberVerified, "leads:delete"), false);
  assert.equal(can(memberVerified, "org:manage"), false);
  assert.equal(can(memberVerified, "studio:read"), true);
  assert.equal(can(memberVerified, "studio:generate"), true);
});

test("owner has manage permissions", () => {
  const owner: Principal = { ...memberVerified, orgRole: "owner" };
  assert.equal(can(owner, "org:manage"), true);
  assert.equal(can(owner, "leads:delete"), true);
});

test("platform admin without MFA cannot access admin", () => {
  const admin: Principal = {
    kind: "user",
    orgRole: null,
    selfServeRole: null,
    platformRole: "platform_admin",
    emailVerified: true,
    mfaAal: "aal1",
  };
  assert.equal(can(admin, "admin:access"), false);
  assert.equal(can(admin, "admin:sensitive"), false);
});

test("platform admin with AAL2 can access admin", () => {
  const admin: Principal = {
    kind: "user",
    orgRole: null,
    selfServeRole: null,
    platformRole: "platform_admin",
    emailVerified: true,
    mfaAal: "aal2",
  };
  assert.equal(can(admin, "admin:access"), true);
  assert.equal(can(admin, "admin:sensitive"), true);
  assert.ok(permissionsFor(admin).includes("admin:access"));
});

test("client cannot escalate via missing org role", () => {
  const escalated: Principal = {
    kind: "user",
    orgRole: null,
    selfServeRole: "agency",
    platformRole: null,
    emailVerified: true,
    mfaAal: null,
  };
  assert.equal(can(escalated, "leads:read"), false);
});
