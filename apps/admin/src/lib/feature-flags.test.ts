import assert from "node:assert/strict";
import { test } from "node:test";
import { ADMIN_FEATURE_FLAGS, isAdminFeatureEnabled } from "./feature-flags";

test("marketplace and finance flags default off", () => {
  assert.equal(ADMIN_FEATURE_FLAGS.marketplaceLive, false);
  assert.equal(ADMIN_FEATURE_FLAGS.regionalMediaLive, false);
  assert.equal(ADMIN_FEATURE_FLAGS.campaignModerationLive, false);
  assert.equal(ADMIN_FEATURE_FLAGS.billingLive, false);
  assert.equal(ADMIN_FEATURE_FLAGS.financeLive, false);
  assert.equal(ADMIN_FEATURE_FLAGS.paymentsProvider, false);
  assert.equal(isAdminFeatureEnabled("cmsLive"), false);
});
