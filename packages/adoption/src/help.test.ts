import assert from "node:assert/strict";
import { test } from "node:test";
import { buildHelpContextForAi, searchHelpArticles } from "./help.ts";

test("searchHelpArticles ranks title hits", () => {
  const hits = searchHelpArticles("lead crm");
  assert.ok(hits.length > 0);
  assert.ok(hits[0]!.title.toLowerCase().includes("lead") || hits[0]!.id.includes("lead"));
});

test("buildHelpContextForAi returns sources or honest empty guidance", () => {
  const ctx = buildHelpContextForAi("tenant isolation RLS");
  assert.match(ctx, /Source|do not know/i);
  const empty = buildHelpContextForAi("zzzz-nonexistent-topic-xyz");
  assert.match(empty, /do not know/i);
});
