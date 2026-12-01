import assert from "node:assert/strict";
import test from "node:test";
import { OUTPUT_PARSERS, runStudioGenerator, validateGeneratorInput } from "./generators";

test("caption input validation", () => {
  assert.ok(validateGeneratorInput({ tool: "caption", language: "en", fields: {} }));
  assert.equal(
    validateGeneratorInput({
      tool: "caption",
      language: "hi",
      fields: { topic: "tea", audience: "genz", tone: "warm", platform: "instagram" },
    }),
    null,
  );
});

test("calendar rejects oversized range", () => {
  const err = validateGeneratorInput({
    tool: "content_calendar",
    language: "en",
    fields: {
      objective: "awareness",
      channels: "ig",
      frequency: "daily",
      startDate: "2026-01-01",
      endDate: "2026-03-01",
      timezone: "Asia/Kolkata",
    },
  });
  assert.match(String(err), /31 days/);
});

test("campaign budget must reconcile", () => {
  const bad = OUTPUT_PARSERS.campaign_plan({
    objectives: ["Launch"],
    audience: "SMB",
    deliverables: ["3 reels"],
    budgetTotal: 1000,
    budgetAllocation: [
      { label: "Ads", amount: 700, percent: 70 },
      { label: "Creator", amount: 200, percent: 20 },
    ],
    assumptions: ["CPC unknown"],
    disclaimer: "No guaranteed ROI",
  });
  assert.equal(bad, null);

  const good = OUTPUT_PARSERS.campaign_plan({
    objectives: ["Launch"],
    audience: "SMB",
    deliverables: ["3 reels"],
    budgetTotal: 1000,
    budgetAllocation: [
      { label: "Ads", amount: 700, percent: 70 },
      { label: "Creator", amount: 300, percent: 30 },
    ],
    assumptions: ["CPC unknown"],
    disclaimer: "No guaranteed ROI",
  });
  assert.ok(good);
  assert.equal(good?.budgetTotal, 1000);
});

test("content ideas dedupe titles", () => {
  const parsed = OUTPUT_PARSERS.content_ideas({
    ideas: [
      { title: "Same", hook: "a", format: "reel" },
      { title: "Same", hook: "b", format: "carousel" },
      { title: "Other", hook: "c", format: "story" },
    ],
  });
  assert.equal(parsed?.ideas.length, 2);
});

test("hashtags strip fabricated popularity suffixes", () => {
  const parsed = OUTPUT_PARSERS.hashtags({
    platform: "instagram",
    hashtags: ["#tea (12k posts)", "#chai"],
    notes: "suggestions",
  });
  assert.deepEqual(parsed?.hashtags, ["#tea", "#chai"]);
});

test("generator gated without key", async () => {
  const result = await runStudioGenerator(
    {
      tool: "caption",
      language: "gu",
      fields: { topic: "chai", audience: "locals", tone: "friendly", platform: "instagram" },
    },
    { env: {} },
  );
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.gated, true);
    assert.equal(result.errorCode, "missing_key");
  }
});

test("multilingual language reaches model system prompt", async () => {
  let body = "";
  const fetchImpl: typeof fetch = async (_url, init) => {
    body = String(init?.body ?? "");
    return new Response(
      JSON.stringify({
        choices: [
          {
            message: {
              content: JSON.stringify({
                platform: "instagram",
                captions: ["नमस्ते"],
                notes: "ok",
              }),
            },
          },
        ],
        usage: { prompt_tokens: 3, completion_tokens: 2 },
      }),
      { status: 200 },
    );
  };

  const result = await runStudioGenerator(
    {
      tool: "caption",
      language: "hi",
      fields: { topic: "chai", audience: "locals", tone: "warm", platform: "instagram" },
    },
    { env: { OPENAI_API_KEY: "sk-test" }, fetchImpl },
  );
  assert.equal(result.ok, true);
  assert.match(body, /Hindi/);
  if (result.ok) {
    const data = result.data as { captions: string[] };
    assert.equal(data.captions[0], "नमस्ते");
  }
});
