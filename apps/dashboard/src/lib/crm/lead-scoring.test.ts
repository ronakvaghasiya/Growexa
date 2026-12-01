import assert from "node:assert/strict";
import test from "node:test";
import { scoreLead } from "./lead-scoring";

test("score is bounded and explainable", () => {
  const empty = scoreLead({
    status: "new",
    hasEmail: false,
    hasPhone: false,
    hasSource: false,
    hasConsent: false,
    hasNextAction: false,
    notesLength: 0,
  });
  assert.equal(empty.total, 5);
  assert.ok(empty.parts.every((p) => p.reason.length > 0));

  const full = scoreLead({
    status: "qualified",
    hasEmail: true,
    hasPhone: true,
    hasSource: true,
    hasConsent: true,
    hasNextAction: true,
    notesLength: 40,
    aiIntent: "high",
  });
  assert.ok(full.total <= 100);
  assert.ok(full.total >= 80);
});

test("missing AI signal does not invent points", () => {
  const a = scoreLead({
    status: "new",
    hasEmail: true,
    hasPhone: false,
    hasSource: false,
    hasConsent: false,
    hasNextAction: false,
    notesLength: 0,
  });
  const b = scoreLead({
    status: "new",
    hasEmail: true,
    hasPhone: false,
    hasSource: false,
    hasConsent: false,
    hasNextAction: false,
    notesLength: 0,
    aiIntent: null,
  });
  assert.equal(a.total, b.total);
});
