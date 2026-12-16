/** Simulation interpreter — never invokes Meta send paths. */

import type { WorkflowGraph, WorkflowNode } from "./schema";
import { validateWorkflowGraph } from "./schema";

export type SimTriggerEvent = {
  channel: "instagram" | "whatsapp";
  text: string;
  externalUser: string;
};

export type TraceStep = {
  nodeId: string;
  type: string;
  label: string;
  detail: string;
};

export type SimulationResult = {
  ok: true;
  outcome: "completed" | "blocked" | "error";
  replyBody: string | null;
  handover: string | null;
  tags: string[];
  trace: TraceStep[];
  liveSendBlocked: true;
};

export function runWorkflowSimulation(input: {
  graph: WorkflowGraph;
  event: SimTriggerEvent;
}): SimulationResult | { ok: false; error: string } {
  const valid = validateWorkflowGraph(input.graph);
  if (!valid.ok) return { ok: false, error: valid.error };

  const byId = new Map(input.graph.nodes.map((n) => [n.id, n]));
  const outs = new Map<string, string[]>();
  for (const e of input.graph.edges) {
    const list = outs.get(e.from) ?? [];
    list.push(e.to);
    outs.set(e.from, list);
  }

  const trigger = input.graph.nodes.find((n) => n.type.startsWith("trigger_"));
  if (!trigger) return { ok: false, error: "missing_trigger" };

  const channelOk =
    (trigger.type === "trigger_wa_inbound" && input.event.channel === "whatsapp") ||
    (trigger.type.startsWith("trigger_ig") && input.event.channel === "instagram") ||
    trigger.type === "trigger_ig_comment" ||
    trigger.type === "trigger_ig_dm";

  const trace: TraceStep[] = [
    {
      nodeId: trigger.id,
      type: trigger.type,
      label: trigger.label,
      detail: channelOk
        ? `Matched simulated ${input.event.channel} event from ${input.event.externalUser}`
        : `Channel mismatch — continuing in simulation mode`,
    },
  ];

  let replyBody: string | null = null;
  let handover: string | null = null;
  const tags: string[] = [];
  let cursor: string | undefined = (outs.get(trigger.id) ?? [])[0];
  let steps = 0;

  while (cursor && steps < 50) {
    steps += 1;
    const node = byId.get(cursor);
    if (!node) break;

    if (node.type === "condition_keyword") {
      const kw = String(node.config?.keyword ?? "").toLowerCase();
      const hit = kw.length === 0 || input.event.text.toLowerCase().includes(kw);
      trace.push({
        nodeId: node.id,
        type: node.type,
        label: node.label,
        detail: hit ? `Keyword matched: ${kw || "(any)"}` : `Keyword miss: ${kw}`,
      });
      if (!hit) {
        return {
          ok: true,
          outcome: "blocked",
          replyBody: null,
          handover,
          tags,
          trace,
          liveSendBlocked: true,
        };
      }
    } else if (node.type === "delay") {
      const ms = Number(node.config?.delayMs ?? 0);
      const safeMs = Number.isFinite(ms) && ms >= 0 ? Math.min(ms, 86_400_000) : 0;
      trace.push({
        nodeId: node.id,
        type: node.type,
        label: node.label,
        detail: `Simulated delay ${safeMs}ms (not wall-clock wait in sim)`,
      });
    } else if (node.type === "condition_branch") {
      const mode = String(node.config?.mode ?? "contains");
      const needle = String(node.config?.value ?? "").toLowerCase();
      const hay = input.event.text.toLowerCase();
      const hit =
        mode === "equals"
          ? hay === needle
          : mode === "starts_with"
            ? hay.startsWith(needle)
            : hay.includes(needle);
      const outsList = outs.get(node.id) ?? [];
      // Edge 0 = true branch, edge 1 = false branch when both present
      const next = hit ? outsList[0] : outsList[1] ?? outsList[0];
      trace.push({
        nodeId: node.id,
        type: node.type,
        label: node.label,
        detail: hit ? `Branch true (${mode}: ${needle || "(empty)"})` : `Branch false (${mode})`,
      });
      cursor = next;
      continue;
    } else if (node.type === "action_reply_template") {
      replyBody = String(
        node.config?.body ?? "Simulated reply — Meta live send remains blocked.",
      );
      trace.push({
        nodeId: node.id,
        type: node.type,
        label: node.label,
        detail: `Queued simulated reply (${replyBody.length} chars) — live send blocked`,
      });
    } else if (node.type === "action_set_handover") {
      handover = String(node.config?.state ?? "agent");
      trace.push({
        nodeId: node.id,
        type: node.type,
        label: node.label,
        detail: `Handover → ${handover}`,
      });
    } else if (node.type === "action_tag_lead") {
      const tag = String(node.config?.tag ?? "simulated");
      tags.push(tag);
      trace.push({
        nodeId: node.id,
        type: node.type,
        label: node.label,
        detail: `Tag: ${tag}`,
      });
    } else if (node.type === "end") {
      trace.push({
        nodeId: node.id,
        type: node.type,
        label: node.label,
        detail: "Simulation complete",
      });
      break;
    } else {
      trace.push({
        nodeId: node.id,
        type: node.type,
        label: node.label,
        detail: "Passed",
      });
    }

    cursor = (outs.get(node.id) ?? [])[0];
  }

  return {
    ok: true,
    outcome: "completed",
    replyBody,
    handover,
    tags,
    trace,
    liveSendBlocked: true,
  };
}

export function describeNode(node: WorkflowNode): string {
  return `${node.type}: ${node.label}`;
}
