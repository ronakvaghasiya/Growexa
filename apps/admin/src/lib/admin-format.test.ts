import assert from "node:assert/strict";
import { test } from "node:test";
import { formatBps, formatInrMinor, formatIso, shortId } from "./admin-format";

test("formatInrMinor formats paise as INR", () => {
  const out = formatInrMinor(99900, "INR");
  assert.match(out, /999/);
  assert.equal(formatInrMinor(null), "—");
});

test("formatBps converts basis points", () => {
  assert.equal(formatBps(250), "2.50%");
  assert.equal(formatBps(undefined), "—");
});

test("formatIso and shortId are deterministic", () => {
  assert.equal(formatIso("2026-01-15T12:00:00.000Z"), "2026-01-15 12:00:00Z");
  assert.equal(shortId("abcdefghijklmnop"), "abcdefgh…");
  assert.equal(shortId("short"), "short");
});
