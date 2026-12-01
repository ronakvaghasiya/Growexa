import assert from "node:assert/strict";
import test from "node:test";
import {
  evaluateMessagingPolicy,
  STANDARD_MESSAGING_WINDOW_MS,
  validateOutboundText,
} from "./policy";

test("deny unsolicited and expired windows", () => {
  const base = {
    liveSendAllowed: true,
    accountActive: true,
    tokenUsable: true,
    now: 1_000_000,
  };
  assert.equal(
    evaluateMessagingPolicy({
      ...base,
      messageType: "unsolicited",
      userMessageAt: 999_000,
    }).allowed,
    false,
  );
  assert.equal(
    evaluateMessagingPolicy({
      ...base,
      messageType: "dm_reply",
      userMessageAt: 1_000_000 - STANDARD_MESSAGING_WINDOW_MS - 1,
    }).allowed,
    false,
  );
  assert.equal(
    evaluateMessagingPolicy({
      ...base,
      messageType: "dm_reply",
      userMessageAt: 999_000,
    }).allowed,
    true,
  );
});

test("opt-out and gated live send", () => {
  const denied = evaluateMessagingPolicy({
    messageType: "dm_reply",
    userMessageAt: Date.now(),
    liveSendAllowed: false,
    accountActive: true,
    tokenUsable: true,
  });
  assert.equal(denied.allowed, false);

  const opt = evaluateMessagingPolicy({
    messageType: "dm_reply",
    userMessageAt: Date.now(),
    liveSendAllowed: true,
    accountActive: true,
    tokenUsable: true,
    optedOut: true,
  });
  assert.equal(opt.allowed, false);
});

test("validate outbound text length", () => {
  assert.equal(validateOutboundText("").allowed, false);
  assert.equal(validateOutboundText("a".repeat(1001)).allowed, false);
  assert.equal(validateOutboundText("hello").allowed, true);
});
