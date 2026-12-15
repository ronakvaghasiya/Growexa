import assert from "node:assert/strict";
import { test } from "node:test";
import { canAccessAdminPath, filterAdminNav } from "./nav";

test("super_admin sees core routes unlocked", () => {
  const nav = filterAdminNav("super_admin");
  const overview = nav.find((n) => n.id === "overview");
  const users = nav.find((n) => n.id === "users");
  const audit = nav.find((n) => n.id === "audit");
  assert.ok(overview && !overview.locked);
  assert.ok(users && !users.locked);
  assert.ok(audit && !audit.locked);
});

test("finance role cannot see users write surfaces", () => {
  const nav = filterAdminNav("finance");
  assert.equal(
    nav.some((n) => n.id === "users"),
    false,
  );
  assert.ok(nav.some((n) => n.id === "finance"));
});

test("support cannot manage roles/settings", () => {
  const nav = filterAdminNav("support");
  assert.equal(nav.some((n) => n.id === "roles"), false);
  assert.equal(nav.some((n) => n.id === "settings"), false);
  assert.ok(nav.some((n) => n.id === "users"));
});

test("gated commerce items appear locked for super_admin", () => {
  const nav = filterAdminNav("super_admin");
  const billing = nav.find((n) => n.id === "billing");
  assert.ok(billing?.locked);
});

test("commercial metrics nav is unlocked without inventing financeLive", () => {
  const nav = filterAdminNav("super_admin");
  const commercial = nav.find((n) => n.id === "commercial");
  assert.ok(commercial && !commercial.locked);
  assert.equal(canAccessAdminPath("/admin/commercial", "finance"), true);
});

test("support + verification queues unlocked; marketplaceLive still gates creators commerce", () => {
  const nav = filterAdminNav("super_admin");
  const support = nav.find((n) => n.id === "support");
  const verification = nav.find((n) => n.id === "verification");
  const moderation = nav.find((n) => n.id === "moderation");
  const commissions = nav.find((n) => n.id === "commissions");
  assert.ok(support && !support.locked);
  assert.ok(verification && !verification.locked);
  assert.ok(moderation && !moderation.locked);
  assert.ok(commissions?.locked);
});

test("Batch D cms/coupons/expenses unlocked without billingLive or financeLive", () => {
  const nav = filterAdminNav("super_admin");
  const cms = nav.find((n) => n.id === "cms");
  const coupons = nav.find((n) => n.id === "coupons");
  const expenses = nav.find((n) => n.id === "expenses");
  const billing = nav.find((n) => n.id === "billing");
  assert.ok(cms && !cms.locked);
  assert.ok(coupons && !coupons.locked);
  assert.ok(expenses && !expenses.locked);
  assert.ok(billing?.locked);
});

test("Batch E P&L/tax unlocked without financeLive or billingLive", () => {
  const nav = filterAdminNav("super_admin");
  const pnl = nav.find((n) => n.id === "finance");
  const tax = nav.find((n) => n.id === "tax");
  const billing = nav.find((n) => n.id === "billing");
  assert.ok(pnl && !pnl.locked);
  assert.ok(tax && !tax.locked);
  assert.ok(billing?.locked);
  assert.equal(canAccessAdminPath("/admin/finance", "finance"), true);
  assert.equal(canAccessAdminPath("/admin/tax", "finance"), true);
});

test("Batch F credits/usage/automation logs/refunds unlocked without providers", () => {
  const nav = filterAdminNav("super_admin");
  const credits = nav.find((n) => n.id === "ai-credits");
  const usage = nav.find((n) => n.id === "api-usage");
  const automation = nav.find((n) => n.id === "automation");
  const refunds = nav.find((n) => n.id === "refunds");
  const transactions = nav.find((n) => n.id === "transactions");
  const billing = nav.find((n) => n.id === "billing");
  assert.ok(credits && !credits.locked);
  assert.ok(usage && !usage.locked);
  assert.ok(automation && !automation.locked);
  assert.ok(refunds && !refunds.locked);
  assert.ok(transactions?.locked);
  assert.ok(billing?.locked);
  assert.equal(canAccessAdminPath("/admin/ai-credits", "finance"), true);
  assert.equal(canAccessAdminPath("/admin/api-usage", "finance"), true);
  assert.equal(canAccessAdminPath("/admin/refunds", "finance"), true);
});

test("path access respects permissions", () => {
  assert.equal(canAccessAdminPath("/admin/users", "finance"), false);
  assert.equal(canAccessAdminPath("/admin/finance", "finance"), true);
  assert.equal(canAccessAdminPath("/admin/settings", "super_admin"), true);
});
