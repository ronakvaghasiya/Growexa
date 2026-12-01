import assert from "node:assert/strict";
import test from "node:test";
import { matchKeywordRules, sortRulesByPrecedence, validateAutomationRule } from "./rules";

test("validate rules server-side", () => {
  const bad = validateAutomationRule({
    organizationId: "org",
    name: "kw",
    triggerType: "keyword_dm",
    keywords: [],
    replyBody: "hi",
  });
  assert.equal(bad.ok, false);

  const ok = validateAutomationRule({
    organizationId: "org",
    name: "Price",
    triggerType: "keyword_dm",
    keywords: ["price", "cost"],
    replyBody: "Our menu: {{keyword}}",
    priority: 10,
    enabled: true,
  });
  assert.equal(ok.ok, true);
});

test("deterministic precedence + keyword match", () => {
  const rules = [
    {
      id: "b",
      organizationId: "org",
      igAccountId: null,
      name: "B",
      triggerType: "keyword_dm" as const,
      keywords: ["price"],
      conditions: {},
      templateId: null,
      replyBody: "b",
      priority: 20,
      enabled: true,
    },
    {
      id: "a",
      organizationId: "org",
      igAccountId: null,
      name: "A",
      triggerType: "keyword_dm" as const,
      keywords: ["price"],
      conditions: {},
      templateId: null,
      replyBody: "a",
      priority: 10,
      enabled: true,
    },
  ];
  const sorted = sortRulesByPrecedence(rules);
  assert.equal(sorted[0]?.id, "a");
  const matched = matchKeywordRules(rules, "What is the PRICE today?");
  assert.equal(matched?.id, "a");
});
