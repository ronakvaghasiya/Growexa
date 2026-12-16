import assert from "node:assert/strict";
import test from "node:test";
import { runAgentTurn } from "./runtime";

test("runAgentTurn gates without OPENAI_API_KEY", async () => {
  const result = await runAgentTurn({
    organizationId: "00000000-0000-0000-0000-000000000001",
    agentKey: "sales",
    userMessage: "Qualify this lead",
    actorUserId: "00000000-0000-0000-0000-000000000002",
    supabase: {
      from: () => ({
        select: () => ({ eq: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null }) }) }) }),
        insert: () => ({ select: () => ({ single: async () => ({ data: null }) }) }),
        update: () => ({ eq: () => ({ eq: async () => ({}) }) }),
        upsert: async () => ({}),
      }),
    },
    env: {},
  });
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.errorCode, "missing_key");
    assert.equal(result.openaiConfigured, false);
  }
});
