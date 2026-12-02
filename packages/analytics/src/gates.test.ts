import assert from "node:assert/strict";
import test from "node:test";
import {
  evaluateAnalyticsGates,
  isGa4LiveAllowed,
  isMetaInsightsLiveAllowed,
  isReportEmailLiveAllowed,
} from "./gates";

test("all provider lives fail-closed without env", () => {
  assert.equal(isGa4LiveAllowed({}), false);
  assert.equal(isMetaInsightsLiveAllowed({}), false);
  assert.equal(isReportEmailLiveAllowed({}), false);
  const g = evaluateAnalyticsGates({});
  assert.equal(g.ga4LiveAllowed, false);
  assert.ok(g.reasons.length >= 3);
});

test("GA4 live requires property + credentials + flag", () => {
  assert.equal(
    isGa4LiveAllowed({
      GA4_PROPERTY_ID: "properties/123",
      GA4_SERVICE_ACCOUNT_JSON: "{}",
    }),
    false,
  );
  assert.equal(
    isGa4LiveAllowed({
      GA4_PROPERTY_ID: "properties/123",
      GA4_SERVICE_ACCOUNT_JSON: "{}",
      GROWEXA_GA4_LIVE: "true",
    }),
    true,
  );
});

test("Meta insights require app + review/live", () => {
  assert.equal(
    isMetaInsightsLiveAllowed({
      META_APP_ID: "1",
      META_APP_SECRET: "s",
    }),
    false,
  );
  assert.equal(
    isMetaInsightsLiveAllowed({
      META_APP_ID: "1",
      META_APP_SECRET: "s",
      META_APP_REVIEW_STATUS: "approved",
    }),
    true,
  );
});
