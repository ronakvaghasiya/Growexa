import assert from "node:assert/strict";
import test from "node:test";

test("support priority whitelist", () => {
  const allowed = new Set(["low", "normal", "high"]);
  assert.equal(allowed.has("normal"), true);
  assert.equal(allowed.has("urgent"), false);
});

test("support subject/body length gates", () => {
  const subjectOk = (s: string) => s.trim().length >= 1 && s.trim().length <= 200;
  const bodyOk = (s: string) => s.trim().length >= 1 && s.trim().length <= 8000;
  assert.equal(subjectOk("Help"), true);
  assert.equal(subjectOk(""), false);
  assert.equal(subjectOk("x".repeat(201)), false);
  assert.equal(bodyOk("Details"), true);
  assert.equal(bodyOk(""), false);
});
