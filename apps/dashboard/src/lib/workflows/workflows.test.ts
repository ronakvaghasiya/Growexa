import assert from "node:assert/strict";
import test from "node:test";
import { runLocalWorkflow, buildRunIdempotencyKey } from "./engine";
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

test("delay + branch nodes simulate without Meta send", () => {
  const graph = {
    nodes: [
      {
        id: "trigger-1",
        type: "trigger_ig_comment" as const,
        label: "IG comment",
        x: 0,
        y: 0,
        config: {},
      },
      {
        id: "delay-1",
        type: "delay" as const,
        label: "Wait",
        x: 100,
        y: 0,
        config: { delayMs: 5000 },
      },
      {
        id: "branch-1",
        type: "condition_branch" as const,
        label: "Contains hello",
        x: 200,
        y: 0,
        config: { mode: "contains", value: "hello" },
      },
      {
        id: "reply-1",
        type: "action_reply_template" as const,
        label: "Reply",
        x: 300,
        y: 0,
        config: { body: "Hi from sim" },
      },
      {
        id: "end-1",
        type: "end" as const,
        label: "End",
        x: 400,
        y: 0,
        config: {},
      },
    ],
    edges: [
      { id: "e0", from: "trigger-1", to: "delay-1" },
      { id: "e1", from: "delay-1", to: "branch-1" },
      { id: "e2", from: "branch-1", to: "reply-1" },
      { id: "e3", from: "reply-1", to: "end-1" },
    ],
  };
  const result = runWorkflowSimulation({
    graph,
    event: { channel: "instagram", text: "hello world", externalUser: "sim_user" },
  });
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.liveSendBlocked, true);
  assert.equal(result.replyBody, "Hi from sim");
  assert.ok(result.trace.some((t) => t.type === "delay"));
  assert.ok(result.trace.some((t) => t.type === "condition_branch"));
});

test("local engine runs extended nodes without Meta send", async () => {
  const result = await runLocalWorkflow({
    graph: {
      nodes: [
        {
          id: "t1",
          type: "trigger_webhook",
          label: "Webhook",
          x: 0,
          y: 0,
          config: {},
        },
        {
          id: "v1",
          type: "action_set_variable",
          label: "Set name",
          x: 100,
          y: 0,
          config: { key: "greet", value: "Hi {{event.user}}" },
        },
        {
          id: "r1",
          type: "action_reply_template",
          label: "Reply",
          x: 200,
          y: 0,
          config: { body: "{{greet}} — local only" },
        },
        { id: "e1", type: "end", label: "End", x: 300, y: 0 },
      ],
      edges: [
        { id: "a", from: "t1", to: "v1" },
        { id: "b", from: "v1", to: "r1" },
        { id: "c", from: "r1", to: "e1" },
      ],
    },
    event: { channel: "whatsapp", text: "ping", externalUser: "local_user" },
    mode: "local",
  });
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.liveSendBlocked, true);
  assert.equal(result.mode, "local");
  assert.equal(result.replyBody, "Hi local_user — local only");
  assert.equal(result.variables.greet, "Hi local_user");
});

test("idempotency key is stable and bounded", () => {
  const key = buildRunIdempotencyKey({
    workflowId: "wf",
    version: 1,
    externalUser: "u",
    textHash: "abc",
  });
  assert.equal(key, "wf:v1:u:abc");
  assert.ok(key.length <= 160);
});
