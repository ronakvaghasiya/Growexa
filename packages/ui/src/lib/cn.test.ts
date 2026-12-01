import assert from "node:assert/strict";
import { test } from "node:test";
import { cn } from "./cn.ts";

test("cn merges conflicting tailwind classes", () => {
  assert.equal(cn("px-2 py-1", "px-4"), "py-1 px-4");
});
