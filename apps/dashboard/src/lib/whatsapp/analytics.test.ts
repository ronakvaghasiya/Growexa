import assert from "node:assert/strict";
import test from "node:test";
import { aggregateWhatsAppAnalytics, reconcileAnalyticsCounts } from "./analytics";
import { evaluateOutboundSend } from "./send";
import { registerSandboxAccount } from "./connection";
import { denyUnsolicited } from "./flows";

const KEY = "c".repeat(64);

test("analytics reconcile + sandbox send eligibility + unsolicited deny", () => {
  const events = [
    {
      organizationId: "org",
      waAccountId: "a1",
      conversationId: "c1",
      outcome: "eligible" as const,
      messageType: "session_reply",
      estimatedCostUsd: 0.0014,
      createdAt: 1,
    },
    {
      organizationId: "org",
      waAccountId: "a1",
      conversationId: "c1",
      outcome: "denied" as const,
      messageType: "unsolicited",
      createdAt: 2,
    },
    {
      organizationId: "other",
      waAccountId: null,
      conversationId: null,
      outcome: "delivered" as const,
      messageType: "session_reply",
      createdAt: 3,
    },
  ];
  const rollup = aggregateWhatsAppAnalytics("org", events);
  assert.equal(rollup.totals.eligible, 1);
  assert.equal(rollup.totals.denied, 1);
  assert.equal(reconcileAnalyticsCounts(events, "org").ok, true);

  const sandbox = registerSandboxAccount(
    { organizationId: "org" },
    { WA_TOKEN_ENCRYPTION_KEY: KEY },
  );
  assert.equal(sandbox.ok, true);
  if (!sandbox.ok) return;

  const send = evaluateOutboundSend({
    organizationId: "org",
    account: sandbox.account,
    waUserId: "u1",
    kind: "session_reply",
    text: "Thanks for reaching out",
    userMessageAt: Date.now(),
    consent: null,
    env: { WA_TOKEN_ENCRYPTION_KEY: KEY },
    dryRun: true,
  });
  assert.equal(send.ok, true);
  if (send.ok) assert.equal(send.status, "eligible");

  assert.equal(denyUnsolicited("org").errorCode, "unsolicited_forbidden");
});
