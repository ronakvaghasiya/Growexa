import assert from "node:assert/strict";
import test from "node:test";
import { defaultHomePath, isDeferredOrgType, isFeatureEnabled } from "./feature-flags";

test("MVP live flags stay off except Lead CRM", () => {
  assert.equal(isFeatureEnabled("creatorLive"), false);
  assert.equal(isFeatureEnabled("brandLive"), false);
  assert.equal(isFeatureEnabled("billingLive"), false);
  assert.equal(isFeatureEnabled("oauthConnectionsLive"), false);
  assert.equal(isFeatureEnabled("notificationsBackend"), false);
  assert.equal(isFeatureEnabled("leadCrmLive"), true);
});

test("deferred org helpers", () => {
  assert.equal(isDeferredOrgType("creator"), true);
  assert.equal(isDeferredOrgType("brand"), true);
  assert.equal(isDeferredOrgType("agency"), false);
  assert.equal(defaultHomePath("business"), "/app");
  assert.equal(defaultHomePath("creator"), "/app/creator");
});
