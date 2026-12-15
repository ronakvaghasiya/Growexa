import assert from "node:assert/strict";
import test from "node:test";
import { runWorkflowSimulation } from "./interpreter";
import { emptyGraph, validateWorkflowGraph } from "./schema";

test("default graph validates", () => {
  const v = validateWorkflowGraph(emptyGraph());
  assert.equal(v.ok, true);
});

test("simulation returns liveSendBlocked and never implies Meta send", () => {
  const result = runWorkflowSimulation({
    graph: emptyGraph(),
    event: { channel: "whatsapp", text: "hello", externalUser: "sim_user" },
  });
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.liveSendBlocked, true);
  assert.ok(result.replyBody);
  assert.ok(result.trace.length >= 2);
});

test("keyword miss blocks without reply", () => {
  const graph = emptyGraph();
  graph.nodes.splice(1, 0, {
    id: "cond-1",
    type: "condition_keyword",
    label: "Need promo",
    x: 160,
    y: 120,
    config: { keyword: "promo" },
  });
  graph.edges = [
    { id: "e0", from: "trigger-1", to: "cond-1" },
    { id: "e1", from: "cond-1", to: "reply-1" },
    { id: "e2", from: "reply-1", to: "end-1" },
  ];
  const result = runWorkflowSimulation({
    graph,
    event: { channel: "whatsapp", text: "hello", externalUser: "sim_user" },
  });
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.outcome, "blocked");
  assert.equal(result.replyBody, null);
});

test("cycle is rejected", () => {
  const bad = emptyGraph();
  bad.edges.push({ id: "loop", from: "end-1", to: "trigger-1" });
  const v = validateWorkflowGraph(bad);
  assert.equal(v.ok, false);
});
