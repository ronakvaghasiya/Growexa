import assert from "node:assert/strict";
import test from "node:test";
import {
  detectOptOutKeyword,
  isMessagingEligible,
  recordOptIn,
  recordOptOut,
} from "./consent";

test("detect opt-out keywords", () => {
  assert.equal(detectOptOutKeyword("Please STOP messaging"), true);
  assert.equal(detectOptOutKeyword("hello there"), false);
});

test("opt-out blocks automated eligibility", () => {
  const out = recordOptOut({
    organizationId: "org",
    waUserId: "+919999999999",
    source: "keyword",
  });
  assert.equal(out.ok, true);
  if (out.ok) {
    assert.equal(isMessagingEligible(out.record).eligible, false);
  }
});

test("marketing requires opt-in", () => {
  const unknown = isMessagingEligible(null, { requireOptIn: true });
  assert.equal(unknown.eligible, false);

  const inn = recordOptIn({
    organizationId: "org",
    waUserId: "9199",
    source: "form",
    evidence: "checkbox",
  });
  assert.equal(inn.ok, true);
  if (inn.ok) {
    assert.equal(isMessagingEligible(inn.record, { requireOptIn: true }).eligible, true);
  }
});
