import assert from "node:assert/strict";
import test from "node:test";
import { searchKnowledgeBase } from "./knowledge";

const KB = `Growexa CRM stores leads per organization.

Refunds require human approval and never invent Razorpay payouts.

AI Studio needs OPENAI_API_KEY on the server.`;

test("searchKnowledgeBase returns ranked matching snippets", () => {
  const hits = searchKnowledgeBase(KB, "refund approval");
  assert.ok(hits.length >= 1);
  assert.match(hits[0]!, /Refunds/i);
});

test("searchKnowledgeBase returns empty for no match", () => {
  assert.deepEqual(searchKnowledgeBase(KB, "quantum teleporter"), []);
});

test("searchKnowledgeBase returns empty for blank query or knowledge", () => {
  assert.deepEqual(searchKnowledgeBase(KB, "  "), []);
  assert.deepEqual(searchKnowledgeBase("", "refund"), []);
});
