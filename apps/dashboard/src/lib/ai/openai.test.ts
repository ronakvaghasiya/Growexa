import assert from "node:assert/strict";
import test from "node:test";
import {
  isOpenAiConfigured,
  redactText,
  resolveMaxOutputTokens,
  structuredChat,
} from "./openai";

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

test("redacts email and phone", () => {
  const scrubbed = redactText("ping me@example.com or +1 555-0100 now");
  assert.equal(scrubbed.includes("me@example.com"), false);
  assert.equal(scrubbed.includes("555"), false);
});

test("token cap respects hard max", () => {
  assert.equal(resolveMaxOutputTokens(99_999, {}), 1_200);
  assert.equal(resolveMaxOutputTokens(50, { GROWEXA_AI_MAX_OUTPUT_TOKENS: "100" }), 50);
});

test("parses structured success", async () => {
  const fetchImpl: typeof fetch = async () =>
    new Response(
      JSON.stringify({
        choices: [{ message: { content: JSON.stringify({ caption: "Hello" }) } }],
        usage: { prompt_tokens: 8, completion_tokens: 4 },
      }),
      { status: 200 },
    );

  const result = await structuredChat(
    { system: "sys", user: "topic" },
    (raw) => {
      const caption = (raw as { caption?: unknown }).caption;
      return typeof caption === "string" ? { caption } : null;
    },
    { env: { OPENAI_API_KEY: "sk-test" }, fetchImpl },
  );
  assert.equal(result.ok, true);
  if (result.ok) assert.equal(result.data.caption, "Hello");
});

test("retries then fails on provider 500", async () => {
  let calls = 0;
  const fetchImpl: typeof fetch = async () => {
    calls += 1;
    return new Response("nope", { status: 500 });
  };

  const result = await structuredChat(
    { system: "sys", user: "x", maxRetries: 1 },
    () => ({ ok: true }),
    { env: { OPENAI_API_KEY: "sk-test" }, fetchImpl, timeoutMs: 2_000 },
  );
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.errorCode, "provider_error");
  assert.equal(calls, 2);
  assert.equal(isOpenAiConfigured({ OPENAI_API_KEY: "sk" }), true);
});

test("invalid schema rejected", async () => {
  const fetchImpl: typeof fetch = async () =>
    new Response(
      JSON.stringify({
        choices: [{ message: { content: JSON.stringify({ wrong: true }) } }],
      }),
      { status: 200 },
    );

  const result = await structuredChat(
    { system: "sys", user: "x" },
    () => null,
    { env: { OPENAI_API_KEY: "sk-test" }, fetchImpl },
  );
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.errorCode, "invalid_schema");
});
