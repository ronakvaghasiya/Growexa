import assert from "node:assert/strict";
import test from "node:test";
import {
  countProviderStates,
  listProviderApprovals,
  providerStateLabel,
} from "./provider-approvals";

test("default env keeps every provider not live or pending — never invents Live", () => {
  const rows = listProviderApprovals({});
  assert.equal(rows.length, 7);
  for (const row of rows) {
    assert.notEqual(row.state, "live", row.id);
    assert.ok(row.summary.length > 0);
    assert.ok(!/SCRUM|Jira|mvp/i.test(row.summary + row.label));
    assert.ok(row.checklist.length > 0);
  }
  const counts = countProviderStates(rows);
  assert.equal(counts.live, 0);
  assert.ok(counts.notLive + counts.pending === rows.length);
});

test("Meta live only when credentials + review approved", () => {
  const rows = listProviderApprovals({
    META_APP_ID: "1",
    META_APP_SECRET: "s",
    META_WEBHOOK_VERIFY_TOKEN: "tok",
    IG_TOKEN_ENCRYPTION_KEY: "a".repeat(64),
    META_APP_REVIEW_STATUS: "approved",
  });
  const ig = rows.find((r) => r.id === "meta-instagram");
  assert.equal(ig?.state, "live");
  assert.equal(providerStateLabel("live"), "Live");
});

test("Razorpay live requires keys + price + payments live + live mode", () => {
  const gated = listProviderApprovals({
    RAZORPAY_KEY_ID: "rzp_live_x",
    RAZORPAY_KEY_SECRET: "sec",
    RAZORPAY_WEBHOOK_SECRET: "whsec",
    RAZORPAY_MODE: "live",
  });
  assert.notEqual(gated.find((r) => r.id === "razorpay")?.state, "live");

  const live = listProviderApprovals({
    RAZORPAY_KEY_ID: "rzp_live_x",
    RAZORPAY_KEY_SECRET: "sec",
    RAZORPAY_WEBHOOK_SECRET: "whsec",
    RAZORPAY_MODE: "live",
    GROWEXA_PRICES_APPROVED: "true",
    GROWEXA_PAYMENTS_LIVE: "true",
  });
  assert.equal(live.find((r) => r.id === "razorpay")?.state, "live");
});
