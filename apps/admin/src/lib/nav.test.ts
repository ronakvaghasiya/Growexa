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

test("payouts/commissions unlock via read flags without paymentsProvider/marketplaceLive", () => {
  const nav = filterAdminNav("super_admin");
  const payouts = nav.find((n) => n.id === "payouts");
  const commissions = nav.find((n) => n.id === "commissions");
  assert.ok(payouts && !payouts.locked);
  assert.ok(commissions && !commissions.locked);
});

test("commercial metrics nav is unlocked without inventing financeLive", () => {
  const nav = filterAdminNav("super_admin");
  const commercial = nav.find((n) => n.id === "commercial");
  assert.ok(commercial && !commercial.locked);
  assert.equal(canAccessAdminPath("/admin/commercial", "finance"), true);
});

test("support + verification queues unlocked; creators unlock via creatorsReadLive", () => {
  const nav = filterAdminNav("super_admin");
  const support = nav.find((n) => n.id === "support");
  const verification = nav.find((n) => n.id === "verification");
  const moderation = nav.find((n) => n.id === "moderation");
  const creators = nav.find((n) => n.id === "creators");
  assert.ok(support && !support.locked);
  assert.ok(verification && !verification.locked);
  assert.ok(moderation && !moderation.locked);
  assert.ok(creators && !creators.locked);
});

test("Batch D cms/coupons/expenses unlocked without billingLive or financeLive", () => {
  const nav = filterAdminNav("super_admin");
  const cms = nav.find((n) => n.id === "cms");
  const coupons = nav.find((n) => n.id === "coupons");
  const expenses = nav.find((n) => n.id === "expenses");
  assert.ok(cms && !cms.locked);
  assert.ok(coupons && !coupons.locked);
  assert.ok(expenses && !expenses.locked);
});

test("Batch E P&L/tax unlocked without financeLive or billingLive", () => {
  const nav = filterAdminNav("super_admin");
  const pnl = nav.find((n) => n.id === "finance");
  const tax = nav.find((n) => n.id === "tax");
  assert.ok(pnl && !pnl.locked);
  assert.ok(tax && !tax.locked);
  assert.equal(canAccessAdminPath("/admin/finance", "finance"), true);
  assert.equal(canAccessAdminPath("/admin/tax", "finance"), true);
});

test("Batch F credits/usage/automation logs/refunds unlocked without providers", () => {
  const nav = filterAdminNav("super_admin");
  const credits = nav.find((n) => n.id === "ai-credits");
  const usage = nav.find((n) => n.id === "api-usage");
  const automation = nav.find((n) => n.id === "automation");
  const refunds = nav.find((n) => n.id === "refunds");
  assert.ok(credits && !credits.locked);
  assert.ok(usage && !usage.locked);
  assert.ok(automation && !automation.locked);
  assert.ok(refunds && !refunds.locked);
  assert.equal(canAccessAdminPath("/admin/ai-credits", "finance"), true);
  assert.equal(canAccessAdminPath("/admin/api-usage", "finance"), true);
  assert.equal(canAccessAdminPath("/admin/refunds", "finance"), true);
});

test("Batch G catalog/subscriptions/transactions unlocked without billingLive", () => {
  const nav = filterAdminNav("super_admin");
  const plans = nav.find((n) => n.id === "plans");
  const pricing = nav.find((n) => n.id === "pricing");
  const billing = nav.find((n) => n.id === "billing");
  const transactions = nav.find((n) => n.id === "transactions");
  assert.ok(plans && !plans.locked);
  assert.ok(pricing && !pricing.locked);
  assert.ok(billing && !billing.locked);
  assert.ok(transactions && !transactions.locked);
  assert.equal(canAccessAdminPath("/admin/plans", "super_admin"), true);
  assert.equal(canAccessAdminPath("/admin/pricing", "super_admin"), true);
  assert.equal(canAccessAdminPath("/admin/billing", "super_admin"), true);
  assert.equal(canAccessAdminPath("/admin/transactions", "finance"), true);
});

test("Batch H commissions/payouts unlocked without marketplaceLive or paymentsProvider", () => {
  const nav = filterAdminNav("super_admin");
  const commissions = nav.find((n) => n.id === "commissions");
  const payouts = nav.find((n) => n.id === "payouts");
  assert.ok(commissions && !commissions.locked);
  assert.ok(payouts && !payouts.locked);
  assert.equal(canAccessAdminPath("/admin/commissions", "super_admin"), true);
  assert.equal(canAccessAdminPath("/admin/payouts", "finance"), true);
});

test("Batch I creators/campaigns/regional reads unlocked without live flags", () => {
  const nav = filterAdminNav("super_admin");
  const creators = nav.find((n) => n.id === "creators");
  const campaigns = nav.find((n) => n.id === "campaigns");
  const media = nav.find((n) => n.id === "media");
  assert.ok(creators && !creators.locked);
  assert.ok(campaigns && !campaigns.locked);
  assert.ok(media && !media.locked);
  assert.equal(canAccessAdminPath("/admin/creators", "super_admin"), true);
  assert.equal(canAccessAdminPath("/admin/campaigns", "super_admin"), true);
  assert.equal(canAccessAdminPath("/admin/media", "super_admin"), true);
});

test("path access respects permissions", () => {
  assert.equal(canAccessAdminPath("/admin/users", "finance"), false);
  assert.equal(canAccessAdminPath("/admin/finance", "finance"), true);
  assert.equal(canAccessAdminPath("/admin/settings", "super_admin"), true);
});
