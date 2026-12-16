/** Native Growexa workflow graph schema — simulation only; no live Meta send nodes. */

export type WorkflowNodeType =
  | "trigger_ig_comment"
  | "trigger_ig_dm"
  | "trigger_wa_inbound"
  | "trigger_webhook"
  | "trigger_schedule"
  | "trigger_crm_lead"
  | "condition_keyword"
  | "condition_branch"
  | "delay"
  | "action_reply_template"
  | "action_set_handover"
  | "action_tag_lead"
  | "action_set_variable"
  | "action_webhook_out"
  | "action_email_template"
  | "action_ai_generate"
  | "action_crm_update"
  | "end";

export type WorkflowNode = {
  id: string;
  type: WorkflowNodeType;
  label: string;
  x: number;
  y: number;
  config?: Record<string, unknown>;
};

export type WorkflowEdge = {
  id: string;
  from: string;
  to: string;
};

export type WorkflowGraph = {
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
};

const TRIGGER_TYPES = new Set<WorkflowNodeType>([
  "trigger_ig_comment",
  "trigger_ig_dm",
  "trigger_wa_inbound",
  "trigger_webhook",
  "trigger_schedule",
  "trigger_crm_lead",
]);

const MAX_NODES = 40;
const MAX_EDGES = 60;

export type GraphValidation =
  | { ok: true }
  | { ok: false; error: string };

export function validateWorkflowGraph(graph: WorkflowGraph): GraphValidation {
  if (!Array.isArray(graph.nodes) || !Array.isArray(graph.edges)) {
    return { ok: false, error: "invalid_graph" };
  }
  if (graph.nodes.length === 0) return { ok: false, error: "empty_graph" };
  if (graph.nodes.length > MAX_NODES) return { ok: false, error: "too_many_nodes" };
  if (graph.edges.length > MAX_EDGES) return { ok: false, error: "too_many_edges" };

  const ids = new Set<string>();
  let triggers = 0;
  for (const n of graph.nodes) {
    if (!n.id || ids.has(n.id)) return { ok: false, error: "duplicate_node_id" };
    ids.add(n.id);
    if (TRIGGER_TYPES.has(n.type)) triggers += 1;
    if (typeof n.label !== "string" || n.label.trim().length < 1) {
      return { ok: false, error: "invalid_node_label" };
    }
  }
  if (triggers !== 1) return { ok: false, error: "exactly_one_trigger_required" };

  for (const e of graph.edges) {
    if (!ids.has(e.from) || !ids.has(e.to)) return { ok: false, error: "edge_orphan" };
    if (e.from === e.to) return { ok: false, error: "self_edge" };
  }

  // Cycle detection (DFS)
  const adj = new Map<string, string[]>();
  for (const n of graph.nodes) adj.set(n.id, []);
  for (const e of graph.edges) adj.get(e.from)!.push(e.to);

  const visiting = new Set<string>();
  const visited = new Set<string>();
  function dfs(id: string): boolean {
    if (visiting.has(id)) return true;
    if (visited.has(id)) return false;
    visiting.add(id);
    for (const next of adj.get(id) ?? []) {
      if (dfs(next)) return true;
    }
    visiting.delete(id);
    visited.add(id);
    return false;
  }
  for (const n of graph.nodes) {
    if (dfs(n.id)) return { ok: false, error: "cycle_detected" };
  }

  return { ok: true };
}

export function emptyGraph(): WorkflowGraph {
  return {
    nodes: [
      {
        id: "trigger-1",
        type: "trigger_wa_inbound",
        label: "WhatsApp inbound (simulated)",
        x: 40,
        y: 120,
        config: {},
      },
      {
        id: "reply-1",
        type: "action_reply_template",
        label: "Simulated reply",
        x: 280,
        y: 120,
        config: { body: "Thanks — this is a simulated Growexa reply." },
      },
      {
        id: "end-1",
        type: "end",
        label: "End",
        x: 520,
        y: 120,
      },
    ],
    edges: [
      { id: "e1", from: "trigger-1", to: "reply-1" },
      { id: "e2", from: "reply-1", to: "end-1" },
    ],
  };
}
