import assert from "node:assert/strict";
import test from "node:test";
import { canTransitionLeadStatus, isLeadStatus } from "./lead-status";

test("lead status enum guard", () => {
  assert.equal(isLeadStatus("new"), true);
  assert.equal(isLeadStatus("nope"), false);
});

test("valid and invalid transitions", () => {
  assert.equal(canTransitionLeadStatus("new", "contacted"), true);
  assert.equal(canTransitionLeadStatus("new", "won"), false);
  assert.equal(canTransitionLeadStatus("qualified", "won"), true);
  assert.equal(canTransitionLeadStatus("won", "won"), true);
});
