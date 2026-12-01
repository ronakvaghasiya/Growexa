import assert from "node:assert/strict";
import test from "node:test";
import { z } from "zod";
import { parseJsonBody, parseWithSchema, safeValidationMessage } from "./validate";

test("rejects malformed and oversized schema input with safe messages", () => {
  const schema = z.object({
    email: z.string().email().max(320),
    notes: z.string().max(10),
  });
  const bad = parseWithSchema(schema, { email: "nope", notes: "abcdefghijklmnop" });
  assert.equal(bad.ok, false);
  if (!bad.ok) {
    assert.match(bad.error, /email|notes/);
    assert.doesNotMatch(bad.error, /Zod|regex|Expected/);
  }
  const ok = parseWithSchema(schema, { email: "a@b.co", notes: "hi" });
  assert.equal(ok.ok, true);
});

test("parseJsonBody enforces byte limit and invalid json", async () => {
  const schema = z.object({ name: z.string().max(20) });
  const huge = new Request("http://localhost", {
    method: "POST",
    body: "x".repeat(100),
  });
  const over = await parseJsonBody(huge, schema, 10);
  assert.equal(over.ok, false);
  if (!over.ok) assert.equal(over.status, 413);

  const badJson = new Request("http://localhost", { method: "POST", body: "{no" });
  const invalid = await parseJsonBody(badJson, schema, 1000);
  assert.equal(invalid.ok, false);
  if (!invalid.ok) assert.equal(invalid.error, "invalid_json");

  const good = new Request("http://localhost", {
    method: "POST",
    body: JSON.stringify({ name: "Ada" }),
  });
  const parsed = await parseJsonBody(good, schema, 1000);
  assert.equal(parsed.ok, true);
  if (parsed.ok) assert.equal(parsed.value.name, "Ada");
});

test("safeValidationMessage stays client-safe", () => {
  const schema = z.object({ notes: z.string().max(10) });
  const parsed = schema.safeParse({ notes: "abcdefghijklmnop" });
  assert.equal(parsed.success, false);
  if (parsed.success) return;
  const msg = safeValidationMessage(parsed.error.issues[0]!);
  assert.equal(msg, "notes too large");
});
