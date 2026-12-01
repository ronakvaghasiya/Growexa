import assert from "node:assert/strict";
import { test } from "node:test";
import { safeRedirectPath } from "./redirects.ts";

test("accepts relative same-origin paths", () => {
  assert.equal(safeRedirectPath("/app/leads"), "/app/leads");
});

test("rejects absolute and protocol-relative URLs", () => {
  assert.equal(safeRedirectPath("https://evil.example/phish"), "/app");
  assert.equal(safeRedirectPath("//evil.example"), "/app");
  assert.equal(safeRedirectPath("\\evil"), "/app");
});

test("uses custom fallback", () => {
  assert.equal(safeRedirectPath(null, "/login"), "/login");
});
