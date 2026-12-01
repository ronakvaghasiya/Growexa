import assert from "node:assert/strict";
import { test } from "node:test";
import { validatePassword } from "./password.ts";

test("rejects short passwords", () => {
  assert.equal(validatePassword("Ab1").ok, false);
});

test("rejects letters-only", () => {
  const r = validatePassword("abcdefghij");
  assert.equal(r.ok, false);
});

test("accepts strong enough password", () => {
  assert.equal(validatePassword("growexa2026").ok, true);
});
