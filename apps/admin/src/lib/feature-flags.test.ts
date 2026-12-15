import assert from "node:assert/strict";
import { test } from "node:test";
import { ADMIN_FEATURE_FLAGS, isAdminFeatureEnabled } from "./feature-flags";

test("marketplace and finance flags default off", () => {
  assert.equal(ADMIN_FEATURE_FLAGS.marketplaceLive, false);
  assert.equal(ADMIN_FEATURE_FLAGS.regionalMediaLive, false);
  assert.equal(ADMIN_FEATURE_FLAGS.campaignModerationLive, false);
  assert.equal(ADMIN_FEATURE_FLAGS.billingLive, false);
  assert.equal(ADMIN_FEATURE_FLAGS.billingCatalogLive, true);
  assert.equal(ADMIN_FEATURE_FLAGS.transactionsReadLive, true);
  assert.equal(ADMIN_FEATURE_FLAGS.financeLive, false);
  assert.equal(ADMIN_FEATURE_FLAGS.pnlLive, true);
  assert.equal(ADMIN_FEATURE_FLAGS.taxPlanningLive, true);
  assert.equal(ADMIN_FEATURE_FLAGS.paymentsProvider, false);
  assert.equal(ADMIN_FEATURE_FLAGS.commissionsReadLive, true);
  assert.equal(ADMIN_FEATURE_FLAGS.payoutsReadLive, true);
  assert.equal(isAdminFeatureEnabled("cmsLive"), true);
  assert.equal(ADMIN_FEATURE_FLAGS.couponsLive, true);
  assert.equal(ADMIN_FEATURE_FLAGS.expensesLive, true);
  assert.equal(ADMIN_FEATURE_FLAGS.aiCreditsLive, true);
  assert.equal(ADMIN_FEATURE_FLAGS.apiUsageLive, true);
  assert.equal(ADMIN_FEATURE_FLAGS.automationLogsLive, true);
  assert.equal(ADMIN_FEATURE_FLAGS.refundsReadLive, true);
  assert.equal(ADMIN_FEATURE_FLAGS.automationWorkflowsLive, false);
  assert.equal(ADMIN_FEATURE_FLAGS.supportTicketsLive, true);
  assert.equal(ADMIN_FEATURE_FLAGS.verificationQueueLive, true);
  assert.equal(isAdminFeatureEnabled("marketplaceLive"), false);
});
