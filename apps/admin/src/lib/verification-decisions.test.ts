import assert from "node:assert/strict";
import { test } from "node:test";

/** Mirrors allow-lists in verification-actions / moderation-actions (no DB). */
const MARKETPLACE = new Set(["in_review", "approved", "rejected"]);
const REGIONAL = new Set(["in_review", "approved", "rejected", "revoked"]);
const REVIEW = new Set(["published", "rejected"]);

function marketplaceOk(decision: string, reason: string) {
  if (!MARKETPLACE.has(decision)) return false;
  if (decision === "rejected" && reason.trim().length < 1) return false;
  return true;
}

function regionalOk(decision: string, reason: string) {
  if (!REGIONAL.has(decision)) return false;
  if (
    (decision === "rejected" || decision === "revoked") &&
    reason.trim().length < 1
  ) {
    return false;
  }
  return true;
}

function reviewOk(decision: string) {
  return REVIEW.has(decision);
}

test("marketplace verification decisions require reason on reject", () => {
  assert.equal(marketplaceOk("approved", ""), true);
  assert.equal(marketplaceOk("rejected", ""), false);
  assert.equal(marketplaceOk("rejected", "incomplete evidence"), true);
  assert.equal(marketplaceOk("submitted", ""), false);
});

test("regional verification allows revoke with reason", () => {
  assert.equal(regionalOk("revoked", "owner withdrew"), true);
  assert.equal(regionalOk("revoked", ""), false);
  assert.equal(regionalOk("in_review", ""), true);
});

test("review moderation only publishes or rejects", () => {
  assert.equal(reviewOk("published"), true);
  assert.equal(reviewOk("rejected"), true);
  assert.equal(reviewOk("pending"), false);
  assert.equal(reviewOk("reported"), false);
});
