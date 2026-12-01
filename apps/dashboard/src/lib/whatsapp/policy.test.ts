import assert from "node:assert/strict";
import test from "node:test";
import { evaluateWhatsAppPolicy, SERVICE_WINDOW_MS } from "./policy";

const base = {
  liveSendAllowed: true,
  accountActive: true,
  tokenUsable: true,
};

test("unsolicited always denied", () => {
  const d = evaluateWhatsAppPolicy({
    ...base,
    kind: "unsolicited",
    userMessageAt: Date.now(),
  });
  assert.equal(d.allowed, false);
  if (!d.allowed) assert.equal(d.errorCode, "unsolicited_forbidden");
});

test("opt-out blocks sends", () => {
  const d = evaluateWhatsAppPolicy({
    ...base,
    kind: "session_reply",
    userMessageAt: Date.now(),
    optedOut: true,
  });
  assert.equal(d.allowed, false);
});

test("session window enforced", () => {
  const now = Date.now();
  const ok = evaluateWhatsAppPolicy({
    ...base,
    kind: "session_reply",
    userMessageAt: now - 1000,
    now,
  });
  assert.equal(ok.allowed, true);

  const expired = evaluateWhatsAppPolicy({
    ...base,
    kind: "session_reply",
    userMessageAt: now - SERVICE_WINDOW_MS - 1,
    now,
  });
  assert.equal(expired.allowed, false);
});

test("template requires approval + opt-in for marketing path", () => {
  const denied = evaluateWhatsAppPolicy({
    ...base,
    kind: "approved_template",
    userMessageAt: null,
    templateApproved: false,
    hasOptIn: true,
  });
  assert.equal(denied.allowed, false);

  const ok = evaluateWhatsAppPolicy({
    ...base,
    kind: "approved_template",
    userMessageAt: null,
    templateApproved: true,
    hasOptIn: true,
  });
  assert.equal(ok.allowed, true);
});
