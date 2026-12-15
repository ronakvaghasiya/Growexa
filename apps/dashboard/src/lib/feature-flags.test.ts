import assert from "node:assert/strict";
import test from "node:test";
import { defaultHomePath, isDeferredOrgType, isFeatureEnabled } from "./feature-flags";

test("commercial live flags stay off except Lead CRM, agency clients, AI Studio, IG + WA + analytics scaffolding", () => {
  assert.equal(isFeatureEnabled("creatorLive"), false);
  assert.equal(isFeatureEnabled("aiStudioLive"), true);
  assert.equal(isFeatureEnabled("brandLive"), false);
  assert.equal(isFeatureEnabled("billingLive"), false);
  assert.equal(isFeatureEnabled("oauthConnectionsLive"), false);
  assert.equal(isFeatureEnabled("instagramAutomationLive"), true);
  assert.equal(isFeatureEnabled("whatsappAutomationLive"), true);
  assert.equal(isFeatureEnabled("analyticsLive"), true);
  assert.equal(isFeatureEnabled("marketplaceLive"), false);
  assert.equal(isFeatureEnabled("marketplaceReadsLive"), true);
  assert.equal(isFeatureEnabled("regionalMediaLive"), false);
  assert.equal(isFeatureEnabled("regionalMediaReadsLive"), true);
  assert.equal(isFeatureEnabled("campaignsLive"), false);
  assert.equal(isFeatureEnabled("campaignsReadsLive"), true);
  assert.equal(isFeatureEnabled("localCatalogWrites"), true);
  assert.equal(isFeatureEnabled("nativeWorkflowBuilderLive"), true);
  assert.equal(isFeatureEnabled("simulatedUnifiedInboxLive"), true);
  assert.equal(isFeatureEnabled("notificationsBackend"), true);
  assert.equal(isFeatureEnabled("leadCrmLive"), true);
  assert.equal(isFeatureEnabled("agencyClientsLive"), true);
});

test("deferred org helpers", () => {
  assert.equal(isDeferredOrgType("creator"), true);
  assert.equal(isDeferredOrgType("brand"), true);
  assert.equal(isDeferredOrgType("agency"), false);
  assert.equal(defaultHomePath("business"), "/app");
  assert.equal(defaultHomePath("creator"), "/app/creator");
});
