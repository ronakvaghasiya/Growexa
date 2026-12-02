import assert from "node:assert/strict";
import test from "node:test";
import { can, type Principal } from "@growexa/auth/permissions";
import { canAccessTenantRow, type MembershipRow } from "@growexa/auth/tenant";
import { ORG_A, ORG_B, USER_A, USER_B, createFixtureStore } from "./fixtures";

const memberships: MembershipRow[] = [
  { organizationId: ORG_A, userId: USER_A, status: "active" },
  { organizationId: ORG_B, userId: USER_B, status: "active" },
];

test("cross-tenant lead read denied", () => {
  const store = createFixtureStore();
  const foreign = store.leads.find((l) => l.organizationId === ORG_B)!;
  assert.equal(canAccessTenantRow(USER_A, foreign, memberships), false);
});

test("same-tenant lead read allowed", () => {
  const store = createFixtureStore();
  const own = store.leads.find((l) => l.organizationId === ORG_A)!;
  assert.equal(canAccessTenantRow(USER_A, own, memberships), true);
});

test("member principal cannot escalate to admin:access", () => {
  const member: Principal = {
    kind: "user",
    orgRole: "member",
    selfServeRole: "agency",
    platformRole: null,
    emailVerified: true,
    mfaAal: "aal1",
  };
  assert.equal(can(member, "admin:access"), false);
  assert.equal(can(member, "admin:sensitive"), false);
});
