import assert from "node:assert/strict";
import test from "node:test";
import {
  isOpenAiConfigured,
  structuredChat,
  toolChat,
  resolveAiModel,
} from "./openai";
import { BUILTIN_AGENTS } from "./agents";
import { isSensitiveTool, toolsForAgent } from "./tools";

test("gated without OPENAI_API_KEY", async () => {
  const result = await structuredChat(
    { system: "sys", user: "hi" },
    () => ({ ok: true }),
    { env: {} },
  );
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.gated, true);
    assert.equal(result.errorCode, "missing_key");
  }
});

test("toolChat gated without key", async () => {
  const result = await toolChat(
    { messages: [{ role: "user", content: "hi" }] },
    { env: {} },
  );
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.errorCode, "missing_key");
});

test("structuredChat parses JSON when key present", async () => {
  const fetchImpl: typeof fetch = async () =>
    new Response(
      JSON.stringify({
        choices: [{ message: { content: JSON.stringify({ answer: 42 }) } }],
        usage: { prompt_tokens: 3, completion_tokens: 2 },
      }),
      { status: 200 },
    );
  const result = await structuredChat(
    { system: "sys", user: "hi" },
    (raw) => {
      if (raw && typeof raw === "object" && "answer" in raw) {
        return raw as { answer: number };
      }
      return null;
    },
    { env: { OPENAI_API_KEY: "sk-test" }, fetchImpl },
  );
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.data.answer, 42);
    assert.equal(result.usage.inputTokens, 3);
  }
});

test("resolveAiModel defaults", () => {
  assert.equal(resolveAiModel({}), "gpt-4o-mini");
  assert.equal(resolveAiModel({ GROWEXA_AI_MODEL: "gpt-4o" }), "gpt-4o");
  assert.equal(isOpenAiConfigured({ OPENAI_API_KEY: "sk" }), true);
});

test("builtin agents and sensitive tools", () => {
  assert.equal(BUILTIN_AGENTS.length, 3);
  assert.ok(toolsForAgent("sales").length >= 3);
  assert.equal(isSensitiveTool("crm_update_status"), true);
  assert.equal(isSensitiveTool("crm_lookup_lead"), false);
});
