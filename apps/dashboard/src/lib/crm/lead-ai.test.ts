import assert from "node:assert/strict";
import test from "node:test";
import { qualifyLeadIntent, redactForAi } from "./lead-ai";

test("AI gated without key", async () => {
  const result = await qualifyLeadIntent(
    { hasEmail: true, hasPhone: false, notes: "Need a pilot" },
    { env: {} },
  );
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.gated, true);
    assert.equal(result.errorCode, "missing_key");
  }
});

test("redacts email and phone from notes", () => {
  const redacted = redactForAi({
    notes: "Call me at +1 555-0100 or me@example.com please",
    hasEmail: true,
    hasPhone: true,
  });
  assert.equal(redacted.notes.includes("me@example.com"), false);
  assert.equal(redacted.notes.includes("555"), false);
});

test("parses structured provider response", async () => {
  const fetchImpl: typeof fetch = async () =>
    new Response(
      JSON.stringify({
        choices: [{ message: { content: JSON.stringify({ intent: "high", rationale: "Budget" }) } }],
        usage: { prompt_tokens: 10, completion_tokens: 5 },
      }),
      { status: 200 },
    );

  const result = await qualifyLeadIntent(
    { hasEmail: true, hasPhone: false, notes: "Budget ready" },
    { env: { OPENAI_API_KEY: "sk-test" }, fetchImpl },
  );
  assert.equal(result.ok, true);
  if (result.ok) assert.equal(result.intent, "high");
});
