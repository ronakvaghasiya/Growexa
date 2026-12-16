/**
 * Local in-process workflow execution engine.
 * Persists runs with mode=local|simulation. Never invokes live Meta/WA send APIs.
 */

import type { WorkflowGraph, WorkflowNodeType } from "./schema";
import { validateWorkflowGraph } from "./schema";
import { runWorkflowSimulation, type SimTriggerEvent, type TraceStep } from "./interpreter";

export type ExecutionMode = "simulation" | "local";

export type EngineTriggerEvent = SimTriggerEvent & {
  variables?: Record<string, string>;
  webhookPayload?: Record<string, unknown>;
};

export type EngineResult = {
  ok: true;
  outcome: "completed" | "blocked" | "error";
  mode: ExecutionMode;
  replyBody: string | null;
  handover: string | null;
  tags: string[];
  variables: Record<string, string>;
  trace: TraceStep[];
  liveSendBlocked: true;
  retriesUsed: number;
};

export type EngineFailure = { ok: false; error: string };

const EXTENDED_TYPES = new Set<string>([
  "trigger_webhook",
  "trigger_schedule",
  "trigger_crm_lead",
  "action_set_variable",
  "action_webhook_out",
  "action_email_template",
  "action_ai_generate",
  "action_crm_update",
]);

/**
 * Validate graph allowing extended local-engine node types (in addition to canvas schema).
 */
export function validateExecutableGraph(graph: WorkflowGraph): { ok: true } | { ok: false; error: string } {
  // Soft-validate: if only known canvas types, use strict schema; else allow extended set.
  const hasExtended = graph.nodes.some((n) => EXTENDED_TYPES.has(n.type));
  if (!hasExtended) return validateWorkflowGraph(graph);

  if (!Array.isArray(graph.nodes) || graph.nodes.length === 0) {
    return { ok: false, error: "empty_graph" };
  }
  if (graph.nodes.length > 60) return { ok: false, error: "too_many_nodes" };
  const ids = new Set<string>();
  let triggers = 0;
  for (const n of graph.nodes) {
    if (!n.id || ids.has(n.id)) return { ok: false, error: "duplicate_node_id" };
    ids.add(n.id);
    if (String(n.type).startsWith("trigger_")) triggers += 1;
  }
  if (triggers !== 1) return { ok: false, error: "exactly_one_trigger_required" };
  for (const e of graph.edges) {
    if (!ids.has(e.from) || !ids.has(e.to)) return { ok: false, error: "edge_orphan" };
  }
  return { ok: true };
}

function interpolate(template: string, vars: Record<string, string>, event: EngineTriggerEvent): string {
  return template.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, key: string) => {
    if (key === "event.text") return event.text;
    if (key === "event.user") return event.externalUser;
    if (key === "event.channel") return event.channel;
    return vars[key] ?? "";
  });
}

/**
 * Run workflow locally (in-process). Delays are recorded but capped wall waits for local runner.
 */
export async function runLocalWorkflow(input: {
  graph: WorkflowGraph;
  event: EngineTriggerEvent;
  mode?: ExecutionMode;
  /** Cap real delay waits (ms) — default 0 for tests / instant local */
  maxRealDelayMs?: number;
  aiGenerate?: (prompt: string) => Promise<string | null>;
}): Promise<EngineResult | EngineFailure> {
  const mode = input.mode ?? "local";
  const valid = validateExecutableGraph(input.graph);
  if (!valid.ok) return { ok: false, error: valid.error };

  // Prefer extended interpreter when extended nodes present; else reuse simulation path.
  const hasExtended = input.graph.nodes.some((n) => EXTENDED_TYPES.has(n.type));
  if (!hasExtended) {
    const sim = runWorkflowSimulation({ graph: input.graph, event: input.event });
    if (!sim.ok) return sim;
    return {
      ok: true,
      outcome: sim.outcome,
      mode,
      replyBody: sim.replyBody,
      handover: sim.handover,
      tags: sim.tags,
      variables: { ...(input.event.variables ?? {}) },
      trace: sim.trace,
      liveSendBlocked: true,
      retriesUsed: 0,
    };
  }

  const byId = new Map(input.graph.nodes.map((n) => [n.id, n]));
  const outs = new Map<string, string[]>();
  for (const e of input.graph.edges) {
    const list = outs.get(e.from) ?? [];
    list.push(e.to);
    outs.set(e.from, list);
  }

  const trigger = input.graph.nodes.find((n) => String(n.type).startsWith("trigger_"));
  if (!trigger) return { ok: false, error: "missing_trigger" };

  const variables: Record<string, string> = { ...(input.event.variables ?? {}) };
  const trace: TraceStep[] = [
    {
      nodeId: trigger.id,
      type: trigger.type,
      label: trigger.label,
      detail: `Local ${mode} trigger (${input.event.channel}) from ${input.event.externalUser}`,
    },
  ];

  let replyBody: string | null = null;
  let handover: string | null = null;
  const tags: string[] = [];
  let cursor: string | undefined = (outs.get(trigger.id) ?? [])[0];
  let steps = 0;
  const maxRealDelay = input.maxRealDelayMs ?? 0;

  while (cursor && steps < 80) {
    steps += 1;
    const node = byId.get(cursor);
    if (!node) break;
    const type = node.type as WorkflowNodeType | string;

    if (type === "condition_keyword") {
      const kw = String(node.config?.keyword ?? "").toLowerCase();
      const hit = kw.length === 0 || input.event.text.toLowerCase().includes(kw);
      trace.push({
        nodeId: node.id,
        type: String(type),
        label: node.label,
        detail: hit ? `Keyword matched: ${kw || "(any)"}` : `Keyword miss: ${kw}`,
      });
      if (!hit) {
        return {
          ok: true,
          outcome: "blocked",
          mode,
          replyBody,
          handover,
          tags,
          variables,
          trace,
          liveSendBlocked: true,
          retriesUsed: 0,
        };
      }
    } else if (type === "condition_branch") {
      const modeCmp = String(node.config?.mode ?? "contains");
      const needle = String(node.config?.value ?? "").toLowerCase();
      const hay = input.event.text.toLowerCase();
      const hit =
        modeCmp === "equals"
          ? hay === needle
          : modeCmp === "starts_with"
            ? hay.startsWith(needle)
            : hay.includes(needle);
      const outsList = outs.get(node.id) ?? [];
      const next = hit ? outsList[0] : outsList[1] ?? outsList[0];
      trace.push({
        nodeId: node.id,
        type: String(type),
        label: node.label,
        detail: hit ? `Branch true` : `Branch false`,
      });
      cursor = next;
      continue;
    } else if (type === "delay") {
      const ms = Number(node.config?.delayMs ?? 0);
      const want = Number.isFinite(ms) && ms >= 0 ? Math.min(ms, 86_400_000) : 0;
      const wait = Math.min(want, maxRealDelay);
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      trace.push({
        nodeId: node.id,
        type: String(type),
        label: node.label,
        detail: `Delay ${want}ms (waited ${wait}ms locally)`,
      });
    } else if (type === "action_set_variable") {
      const key = String(node.config?.key ?? "var").slice(0, 64);
      const value = interpolate(String(node.config?.value ?? ""), variables, input.event).slice(0, 2000);
      variables[key] = value;
      trace.push({
        nodeId: node.id,
        type: String(type),
        label: node.label,
        detail: `Set ${key}`,
      });
    } else if (type === "action_reply_template" || type === "action_email_template") {
      replyBody = interpolate(
        String(node.config?.body ?? "Local Growexa reply — live send blocked."),
        variables,
        input.event,
      );
      trace.push({
        nodeId: node.id,
        type: String(type),
        label: node.label,
        detail: `Queued local ${type === "action_email_template" ? "email" : "reply"} (${replyBody.length} chars) — live send blocked`,
      });
    } else if (type === "action_set_handover") {
      handover = String(node.config?.state ?? "agent");
      trace.push({
        nodeId: node.id,
        type: String(type),
        label: node.label,
        detail: `Handover → ${handover}`,
      });
    } else if (type === "action_tag_lead") {
      const tag = String(node.config?.tag ?? "local");
      tags.push(tag);
      trace.push({
        nodeId: node.id,
        type: String(type),
        label: node.label,
        detail: `Tag: ${tag}`,
      });
    } else if (type === "action_webhook_out") {
      trace.push({
        nodeId: node.id,
        type: String(type),
        label: node.label,
        detail: "Outbound webhook recorded in trace only (no remote call in local engine)",
      });
    } else if (type === "action_ai_generate") {
      const prompt = interpolate(String(node.config?.prompt ?? input.event.text), variables, input.event);
      let text: string | null = null;
      if (input.aiGenerate) {
        text = await input.aiGenerate(prompt);
      }
      if (text) {
        variables.ai_output = text.slice(0, 4000);
        replyBody = text.slice(0, 4000);
        trace.push({
          nodeId: node.id,
          type: String(type),
          label: node.label,
          detail: `AI generate ok (${text.length} chars)`,
        });
      } else {
        trace.push({
          nodeId: node.id,
          type: String(type),
          label: node.label,
          detail: "AI generate skipped — provider not configured or failed",
        });
      }
    } else if (type === "action_crm_update") {
      trace.push({
        nodeId: node.id,
        type: String(type),
        label: node.label,
        detail: "CRM update staged in variables (persist via caller)",
      });
      variables.crm_update = JSON.stringify(node.config ?? {});
    } else if (type === "end") {
      trace.push({
        nodeId: node.id,
        type: String(type),
        label: node.label,
        detail: "Local run complete",
      });
      break;
    } else {
      trace.push({
        nodeId: node.id,
        type: String(type),
        label: node.label,
        detail: "Passed",
      });
    }

    cursor = (outs.get(node.id) ?? [])[0];
  }

  return {
    ok: true,
    outcome: "completed",
    mode,
    replyBody,
    handover,
    tags,
    variables,
    trace,
    liveSendBlocked: true,
    retriesUsed: 0,
  };
}

/** Idempotent key helper for local runs */
export function buildRunIdempotencyKey(parts: {
  workflowId: string;
  version: number;
  externalUser: string;
  textHash: string;
}): string {
  return `${parts.workflowId}:v${parts.version}:${parts.externalUser}:${parts.textHash}`.slice(0, 160);
}

export function hashText(text: string): string {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (Math.imul(31, h) + text.charCodeAt(i)) | 0;
  return Math.abs(h).toString(36);
}
