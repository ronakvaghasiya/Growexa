import assert from "node:assert/strict";
import { test } from "node:test";
import { canAccessTenantRow, filterTenantRows, type MembershipRow, type TenantRow } from "./tenant.ts";

const memberships: MembershipRow[] = [
  { organizationId: "org-a", userId: "user-1", status: "active" },
  { organizationId: "org-b", userId: "user-2", status: "active" },
  { organizationId: "org-a", userId: "user-3", status: "revoked" },
];

const leads: TenantRow[] = [
  { id: "l1", organizationId: "org-a" },
  { id: "l2", organizationId: "org-b" },
];

test("anonymous cannot read tenant rows", () => {
  assert.equal(canAccessTenantRow(null, leads[0]!, memberships), false);
});

test("user cannot cross tenants", () => {
  assert.equal(canAccessTenantRow("user-1", leads[0]!, memberships), true);
  assert.equal(canAccessTenantRow("user-1", leads[1]!, memberships), false);
});

test("revoked membership denied", () => {
  assert.equal(canAccessTenantRow("user-3", leads[0]!, memberships), false);
});

test("platform admin can read all (app-layer; still needs service policies carefully)", () => {
  assert.equal(
    canAccessTenantRow("admin", leads[1]!, memberships, { platformAdmin: true }),
    true,
  );
});

test("filter keeps only accessible rows for two tenants", () => {
  const visible = filterTenantRows("user-1", leads, memberships);
  assert.deepEqual(
    visible.map((r) => r.id),
    ["l1"],
  );
});
