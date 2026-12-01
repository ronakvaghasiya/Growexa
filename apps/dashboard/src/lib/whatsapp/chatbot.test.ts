import assert from "node:assert/strict";
import test from "node:test";
import { generateChatbotReply } from "./chatbot";
import type { KnowledgeDoc } from "./knowledge";

const KEY = "b".repeat(64);

const doc: KnowledgeDoc = {
  id: "d1",
  organizationId: "org",
  title: "Hours",
  content: "We are open 9 to 5 on weekdays.",
  contentHash: "x".repeat(64),
  mimeType: "text/plain",
  byteSize: 20,
  deletedAt: null,
};

test("chatbot grounds on KB; handover without grounding; token cap; bot suspended", () => {
  const now = Date.now();
  const grounded = generateChatbotReply({
    organizationId: "org",
    conversationId: "c1",
    waUserId: "u1",
    userText: "hours",
    userMessageAt: now,
    handoverState: "bot",
    consent: {
      organizationId: "org",
      waUserId: "u1",
      status: "opted_in",
      source: "manual",
      evidence: null,
      optedInAt: now,
      optedOutAt: null,
    },
    docs: [doc],
    accountActive: true,
    tokenUsable: true,
    env: {},
    now,
    dryRun: true,
  });
  assert.equal(grounded.outcome, "eligible");
  assert.ok(grounded.replyText);
  assert.equal(grounded.errorCode, "live_send_gated");

  const noKb = generateChatbotReply({
    organizationId: "org",
    conversationId: "c1",
    waUserId: "u1",
    userText: "zzz",
    userMessageAt: now,
    handoverState: "bot",
    consent: null,
    docs: [],
    accountActive: true,
    tokenUsable: true,
    now,
  });
  assert.equal(noKb.outcome, "handover");

  const capped = generateChatbotReply({
    organizationId: "org",
    conversationId: "c1",
    waUserId: "u1",
    userText: "hours",
    userMessageAt: now,
    handoverState: "bot",
    consent: null,
    docs: [doc],
    accountActive: true,
    tokenUsable: true,
    monthlyTokenUsage: 9999,
    tokenCap: 10,
    now,
  });
  assert.equal(capped.outcome, "handover");
  assert.equal(capped.errorCode, "token_cap");

  const suspended = generateChatbotReply({
    organizationId: "org",
    conversationId: "c1",
    waUserId: "u1",
    userText: "hours",
    userMessageAt: now,
    handoverState: "human",
    consent: null,
    docs: [doc],
    accountActive: true,
    tokenUsable: true,
    now,
  });
  assert.equal(suspended.outcome, "skipped");
  void KEY;
});
