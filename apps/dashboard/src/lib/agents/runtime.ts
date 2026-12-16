/**
 * Tenant-scoped AI agent runtime with tool execution + approval gates.
 */

import {
  composeAgentSystemPrompt,
  getBuiltinAgent,
  isOpenAiConfigured,
  isSensitiveTool,
  toolChat,
  toOpenAiTools,
  toolsForAgent,
  type AgentKey,
  type ChatMessage,
  type EnvMap,
} from "@growexa/ai";
import { estimateUsageCost } from "../ai/cost-rates";
import { searchKnowledgeBase } from "./knowledge";

function estimatedCostMicros(
  inputTokens: number,
  outputTokens: number,
  env: EnvMap | undefined,
  model: string,
): number {
  const cost = estimateUsageCost(inputTokens, outputTokens, env ?? process.env, model);
  return Math.round(cost.totalUsd * 1_000_000);
}

/** Minimal Supabase surface used by the agent runtime (avoids hard dep on supabase-js types). */
export type AgentDb = {
  // Chain shape matches Postgrest builder; keep untyped to avoid pulling supabase-js.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- intentional DB facade
  from: (table: string) => any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- intentional DB facade
  rpc?: (fn: string, args?: Record<string, unknown>) => any;
};

export type AgentRunInput = {
  organizationId: string;
  agentKey: AgentKey;
  userMessage: string;
  actorUserId: string;
  supabase: AgentDb;
  env?: EnvMap;
  /** Max tool rounds */
  maxToolRounds?: number;
};

export type AgentRunResult =
  | {
      ok: true;
      runId: string;
      reply: string;
      status: "completed" | "awaiting_approval";
      usage: { inputTokens: number; outputTokens: number; model: string };
      pendingApprovals: string[];
      openaiConfigured: true;
    }
  | {
      ok: false;
      gated?: boolean;
      error: string;
      errorCode: string;
      openaiConfigured: boolean;
      runId?: string;
    };

type OrgConfig = {
  active: boolean;
  paused: boolean;
  model: string;
  instructions: string;
  knowledge: string;
  enabled_tools: string[];
  monthly_token_budget: number;
  tokens_used_month: number;
  estimated_cost_micros: number;
  budget_month: string;
};

async function loadOrgConfig(
  supabase: AgentDb,
  orgId: string,
  agentKey: AgentKey,
): Promise<OrgConfig | null> {
  const { data } = await supabase
    .from("ai_agent_org_configs")
    .select(
      "active, paused, model, instructions, knowledge, enabled_tools, monthly_token_budget, tokens_used_month, estimated_cost_micros, budget_month",
    )
    .eq("organization_id", orgId)
    .eq("agent_key", agentKey)
    .maybeSingle();
  if (!data) return null;
  const row = data as OrgConfig & { enabled_tools: unknown };
  return {
    ...row,
    enabled_tools: Array.isArray(row.enabled_tools)
      ? (row.enabled_tools as string[])
      : [],
  };
}

async function ensureMonthBudget(
  supabase: AgentDb,
  orgId: string,
  agentKey: AgentKey,
  cfg: OrgConfig,
): Promise<OrgConfig> {
  const monthStart = new Date();
  monthStart.setUTCDate(1);
  monthStart.setUTCHours(0, 0, 0, 0);
  const budgetMonth = monthStart.toISOString().slice(0, 10);
  if (cfg.budget_month === budgetMonth) return cfg;
  await supabase
    .from("ai_agent_org_configs")
    .update({ tokens_used_month: 0, budget_month: budgetMonth, estimated_cost_micros: 0 })
    .eq("organization_id", orgId)
    .eq("agent_key", agentKey);
  return { ...cfg, tokens_used_month: 0, budget_month: budgetMonth };
}

async function countOrgRows(
  supabase: AgentDb,
  table: string,
  organizationId: string,
): Promise<number | null> {
  try {
    const { count, error } = await supabase
      .from(table)
      .select("id", { count: "exact", head: true })
      .eq("organization_id", organizationId);
    if (error) return null;
    return typeof count === "number" ? count : 0;
  } catch {
    return null;
  }
}

/** Sanitize free-text for quoted PostgREST `.or()` ilike patterns (no filter injection). */
export function sanitizeCrmLookupQuery(raw: unknown): string {
  return String(raw ?? "")
    .trim()
    .slice(0, 120)
    // Strip LIKE wildcards + quote/backslash so `"%…%"` values stay literal.
    .replace(/[%_"\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function executeSafeTool(input: {
  name: string;
  args: Record<string, unknown>;
  organizationId: string;
  supabase: AgentDb;
  knowledge: string;
  actorUserId: string;
}): Promise<Record<string, unknown>> {
  const { name, args, organizationId, supabase, knowledge, actorUserId } = input;

  if (name === "knowledge_search") {
    const q = String(args.query ?? "");
    const snippets = searchKnowledgeBase(knowledge, q, 5);
    return {
      snippets,
      matched: snippets.length,
      note:
        snippets.length === 0
          ? "No matching knowledge snippets — update agent knowledge or refine query."
          : "Snippets ranked from organization agent knowledge (local keyword match).",
    };
  }

  if (name === "onboarding_checklist") {
    const { data: progress } = await supabase
      .from("user_adoption_progress")
      .select("welcome_seen_at, tour_status, visit_flags, checklist_dismissed_at")
      .eq("user_id", actorUserId)
      .eq("organization_id", organizationId)
      .eq("surface", "dashboard")
      .maybeSingle();

    const visits =
      progress && typeof (progress as { visit_flags?: unknown }).visit_flags === "object"
        ? ((progress as { visit_flags: Record<string, unknown> }).visit_flags ?? {})
        : {};
    const leadCount = await countOrgRows(supabase, "leads", organizationId);
    const followUpCount = await countOrgRows(supabase, "lead_follow_ups", organizationId);
    const tourStatus = String((progress as { tour_status?: string } | null)?.tour_status ?? "not_started");
    const welcomeSeen = Boolean((progress as { welcome_seen_at?: string | null } | null)?.welcome_seen_at);

    const items = [
      {
        id: "welcome",
        label: "See welcome",
        done: welcomeSeen,
        evidenceUnavailable: !progress,
      },
      {
        id: "tour",
        label: "Start or complete Quick Tour",
        done: tourStatus === "completed" || tourStatus === "in_progress" || tourStatus === "skipped",
        evidenceUnavailable: !progress,
      },
      {
        id: "leads",
        label: "Create first lead",
        done: leadCount !== null && leadCount > 0,
        evidenceUnavailable: leadCount === null,
      },
      {
        id: "follow_ups",
        label: "Schedule a follow-up",
        done: followUpCount !== null && followUpCount > 0,
        evidenceUnavailable: followUpCount === null,
      },
      {
        id: "studio",
        label: "Visit AI Studio",
        done: Boolean(visits.studio),
        evidenceUnavailable: !progress,
      },
      {
        id: "automation",
        label: "Visit automation",
        done: Boolean(visits.automation),
        evidenceUnavailable: !progress,
      },
      {
        id: "integrations",
        label: "Open Integration Centre",
        done: Boolean(visits.integrations),
        evidenceUnavailable: !progress,
      },
    ];

    const complete = items.filter((i) => i.done && !i.evidenceUnavailable).length;
    return {
      items,
      summary: { total: items.length, complete, percent: Math.round((complete / items.length) * 100) },
      note: "Live adoption progress from this workspace — not a live provider status.",
    };
  }

  if (name === "crm_lookup_lead") {
    const query = sanitizeCrmLookupQuery(args.query);
    if (!query) return { leads: [], error: "empty_query" };
    const pattern = `"%${query}%"`;
    const { data } = await supabase
      .from("leads")
      .select("id, full_name, email, phone, status, score")
      .eq("organization_id", organizationId)
      .or(`email.ilike.${pattern},full_name.ilike.${pattern},phone.ilike.${pattern}`)
      .limit(5);
    return { leads: data ?? [], note: "Tenant-scoped only" };
  }

  if (name === "crm_score_lead") {
    const leadId = String(args.leadId ?? "");
    const { data } = await supabase
      .from("leads")
      .select("id, score, status, full_name")
      .eq("organization_id", organizationId)
      .eq("id", leadId)
      .maybeSingle();
    return { lead: data ?? null };
  }

  if (name === "crm_add_note") {
    const leadId = String(args.leadId ?? "");
    const note = String(args.note ?? "").slice(0, 2000);
    if (!leadId || !note) return { ok: false, error: "invalid_args" };
    const { data: lead } = await supabase
      .from("leads")
      .select("id, notes")
      .eq("organization_id", organizationId)
      .eq("id", leadId)
      .maybeSingle();
    if (!lead) return { ok: false, error: "lead_not_found" };
    const prev = String((lead as { notes?: string | null }).notes ?? "");
    const next = `${prev}\n[AI agent] ${note}`.trim().slice(0, 8000);
    const { error } = await supabase
      .from("leads")
      .update({ notes: next })
      .eq("id", leadId)
      .eq("organization_id", organizationId);
    if (error) return { ok: false, error: "note_persist_failed" };
    await supabase.from("lead_activities").insert({
      organization_id: organizationId,
      lead_id: leadId,
      event_type: "ai_note",
      body: note.slice(0, 4000),
      metadata: { source: "ai_agent" },
    });
    return { ok: true };
  }

  if (name === "inbox_draft_reply") {
    return {
      ok: true,
      draft: String(args.draft ?? "").slice(0, 4000),
      conversationId: String(args.conversationId ?? ""),
      sent: false,
      note: "Draft only — not sent to Meta/WhatsApp",
    };
  }

  if (name === "handover_to_human") {
    const conversationId = String(args.conversationId ?? "");
    if (conversationId) {
      await supabase
        .from("sim_conversations")
        .update({ handover_state: "agent" })
        .eq("id", conversationId)
        .eq("organization_id", organizationId);
    }
    return { ok: true, handover: "agent", reason: String(args.reason ?? "") };
  }

  return { ok: false, error: "unknown_tool" };
}

const ALLOWED_LEAD_STATUSES = new Set([
  "new",
  "contacted",
  "qualified",
  "won",
  "lost",
  "archived",
]);

/**
 * Execute a previously approved sensitive tool locally.
 * Never sends live Meta/WhatsApp; inbox_send_reply writes sim_* only.
 */
export async function executeApprovedSensitiveTool(input: {
  name: string;
  args: Record<string, unknown>;
  organizationId: string;
  supabase: AgentDb;
  actorUserId: string;
}): Promise<Record<string, unknown>> {
  const { name, args, organizationId, supabase, actorUserId } = input;

  if (name === "crm_update_status") {
    const leadId = String(args.leadId ?? "").trim();
    const status = String(args.status ?? "").trim().toLowerCase();
    if (!leadId || !ALLOWED_LEAD_STATUSES.has(status)) {
      return { ok: false, error: "invalid_args", executed: false };
    }
    const { data: lead, error: findErr } = await supabase
      .from("leads")
      .select("id, status")
      .eq("organization_id", organizationId)
      .eq("id", leadId)
      .maybeSingle();
    if (findErr || !lead) return { ok: false, error: "lead_not_found", executed: false };

    const prev = String((lead as { status?: string }).status ?? "");
    const { error } = await supabase
      .from("leads")
      .update({ status })
      .eq("id", leadId)
      .eq("organization_id", organizationId);
    if (error) return { ok: false, error: "status_update_failed", executed: false };

    await supabase.from("lead_activities").insert({
      organization_id: organizationId,
      lead_id: leadId,
      actor_user_id: actorUserId,
      event_type: "ai_status_approved",
      body: `Status ${prev} → ${status} (human-approved AI tool)`,
      metadata: { source: "ai_agent_approval", tool: name },
    });
    return {
      ok: true,
      executed: true,
      leadId,
      previousStatus: prev,
      status,
      liveMetaSend: false,
    };
  }

  if (name === "inbox_send_reply") {
    const conversationId = String(args.conversationId ?? "").trim();
    const body = String(args.body ?? "").trim().slice(0, 4000);
    if (!conversationId || !body) {
      return { ok: false, error: "invalid_args", executed: false };
    }
    const { data: conv } = await supabase
      .from("sim_conversations")
      .select("id")
      .eq("id", conversationId)
      .eq("organization_id", organizationId)
      .maybeSingle();
    if (!conv) return { ok: false, error: "conversation_not_found", executed: false };

    const { error } = await supabase.from("sim_messages").insert({
      conversation_id: conversationId,
      organization_id: organizationId,
      direction: "outbound",
      body: `[SIMULATED][AI APPROVED] ${body}`,
      simulated: true,
    });
    if (error) return { ok: false, error: "sim_persist_failed", executed: false };

    await supabase
      .from("sim_conversations")
      .update({ last_message_at: new Date().toISOString() })
      .eq("id", conversationId)
      .eq("organization_id", organizationId);

    return {
      ok: true,
      executed: true,
      conversationId,
      liveMetaSend: false,
      note: "Queued simulated outbound only — Meta/WhatsApp live send remains blocked",
    };
  }

  return {
    ok: false,
    error: "unsupported_sensitive_tool",
    executed: false,
    honesty: "Unknown sensitive tool — no side effects",
  };
}

export async function runAgentTurn(input: AgentRunInput): Promise<AgentRunResult> {
  const env = input.env ?? process.env;
  const openaiConfigured = isOpenAiConfigured(env);
  const builtin = getBuiltinAgent(input.agentKey);

  if (!openaiConfigured) {
    return {
      ok: false,
      gated: true,
      error: "AI gated — OPENAI_API_KEY not configured",
      errorCode: "missing_key",
      openaiConfigured: false,
    };
  }

  const { data: platform } = await input.supabase
    .from("ai_agent_platform_controls")
    .select("globally_enabled, forced_model, max_monthly_token_budget")
    .eq("agent_key", input.agentKey)
    .maybeSingle();

  if (platform && (platform as { globally_enabled: boolean }).globally_enabled === false) {
    return {
      ok: false,
      error: "Agent disabled by platform control",
      errorCode: "platform_disabled",
      openaiConfigured: true,
    };
  }

  let cfg = await loadOrgConfig(input.supabase, input.organizationId, input.agentKey);
  if (!cfg) {
    // Auto-provision inactive config so UI can activate
    await input.supabase.from("ai_agent_org_configs").upsert({
      organization_id: input.organizationId,
      agent_key: input.agentKey,
      active: false,
      model: builtin.defaultModel,
      instructions: builtin.defaultInstructions,
      knowledge: builtin.defaultKnowledge,
      enabled_tools: builtin.tools.map((t) => t.name),
      monthly_token_budget: builtin.defaultMonthlyTokenBudget,
      updated_by: input.actorUserId,
    });
    return {
      ok: false,
      error: "Agent not activated for this organization",
      errorCode: "inactive",
      openaiConfigured: true,
    };
  }

  cfg = await ensureMonthBudget(input.supabase, input.organizationId, input.agentKey, cfg);

  if (!cfg.active) {
    return {
      ok: false,
      error: "Agent not activated for this organization",
      errorCode: "inactive",
      openaiConfigured: true,
    };
  }
  if (cfg.paused) {
    return {
      ok: false,
      error: "Agent paused",
      errorCode: "paused",
      openaiConfigured: true,
    };
  }

  const maxBudget =
    (platform as { max_monthly_token_budget?: number | null } | null)?.max_monthly_token_budget ??
    cfg.monthly_token_budget;
  if (cfg.tokens_used_month >= maxBudget) {
    return {
      ok: false,
      error: "Monthly token budget exhausted",
      errorCode: "budget_exhausted",
      openaiConfigured: true,
    };
  }

  const model =
    ((platform as { forced_model?: string | null } | null)?.forced_model || cfg.model || builtin.defaultModel).slice(
      0,
      80,
    );

  const { data: runRow, error: runErr } = await input.supabase
    .from("ai_agent_runs")
    .insert({
      organization_id: input.organizationId,
      agent_key: input.agentKey,
      status: "running",
      actor_user_id: input.actorUserId,
      input_summary: input.userMessage.slice(0, 500),
      model,
    })
    .select("id")
    .single();

  if (runErr || !runRow) {
    return {
      ok: false,
      error: "Failed to create agent run",
      errorCode: "persist_failed",
      openaiConfigured: true,
    };
  }

  const runId = (runRow as { id: string }).id;
  const system = composeAgentSystemPrompt({
    agent: builtin,
    instructions: cfg.instructions,
    knowledge: cfg.knowledge,
  });

  const enabled = cfg.enabled_tools.length > 0 ? cfg.enabled_tools : builtin.tools.map((t) => t.name);
  const toolSpecs = toolsForAgent(input.agentKey, enabled);
  const messages: ChatMessage[] = [
    { role: "system", content: system },
    { role: "user", content: input.userMessage.slice(0, 8000) },
  ];

  await input.supabase.from("ai_agent_messages").insert([
    { run_id: runId, organization_id: input.organizationId, role: "system", content: system.slice(0, 16000) },
    {
      run_id: runId,
      organization_id: input.organizationId,
      role: "user",
      content: input.userMessage.slice(0, 16000),
    },
  ]);

  let totalIn = 0;
  let totalOut = 0;
  const pendingApprovals: string[] = [];
  const maxRounds = Math.min(input.maxToolRounds ?? 4, 6);
  let finalReply = "";
  let budgetExhaustedMidRun = false;

  for (let round = 0; round < maxRounds; round++) {
    if (cfg.tokens_used_month + totalIn + totalOut >= maxBudget) {
      budgetExhaustedMidRun = true;
      finalReply =
        finalReply ||
        "Stopped early — monthly token budget would be exceeded by another model round.";
      break;
    }

    const result = await toolChat(
      {
        messages,
        tools: toOpenAiTools(toolSpecs),
        temperature: 0.3,
        maxOutputTokens: 1200,
      },
      { env, model },
    );

    if (!result.ok) {
      await input.supabase
        .from("ai_agent_runs")
        .update({
          status: "failed",
          error_code: result.errorCode,
          input_tokens: totalIn,
          output_tokens: totalOut,
          completed_at: new Date().toISOString(),
        })
        .eq("id", runId);
      // Still account partial usage when provider failed after partial rounds
      if (totalIn + totalOut > 0) {
        const partialMicros = estimatedCostMicros(totalIn, totalOut, env, model);
        await input.supabase
          .from("ai_agent_org_configs")
          .update({
            tokens_used_month: cfg.tokens_used_month + totalIn + totalOut,
            estimated_cost_micros: (cfg.estimated_cost_micros ?? 0) + partialMicros,
          })
          .eq("organization_id", input.organizationId)
          .eq("agent_key", input.agentKey);
      }
      return {
        ok: false,
        gated: result.gated,
        error: result.error,
        errorCode: result.errorCode,
        openaiConfigured: true,
        runId,
      };
    }

    totalIn += result.usage.inputTokens;
    totalOut += result.usage.outputTokens;

    if (result.toolCalls.length === 0) {
      finalReply = (result.content ?? "").trim() || "No response.";
      break;
    }

    // OpenAI multi-step protocol: assistant must echo tool_calls before tool results
    messages.push({
      role: "assistant",
      content: result.content ?? "",
      tool_calls: result.toolCalls.map((tc) => ({
        id: tc.id,
        type: "function" as const,
        function: { name: tc.name, arguments: tc.arguments },
      })),
    });

    const enabledSet = new Set(enabled);
    for (const tc of result.toolCalls) {
      let args: Record<string, unknown> = {};
      try {
        args = JSON.parse(tc.arguments || "{}") as Record<string, unknown>;
      } catch {
        args = {};
      }

      if (!enabledSet.has(tc.name)) {
        const disabledResult = {
          status: "tool_disabled",
          message: `Tool "${tc.name}" is not enabled for this agent.`,
        };
        await input.supabase.from("ai_agent_tool_calls").insert({
          run_id: runId,
          organization_id: input.organizationId,
          tool_name: tc.name,
          arguments: args,
          sensitive: isSensitiveTool(tc.name),
          status: "failed",
          result: disabledResult,
        });
        messages.push({
          role: "tool",
          tool_call_id: tc.id,
          content: JSON.stringify(disabledResult),
        });
        continue;
      }

      const sensitive = isSensitiveTool(tc.name);
      const { data: toolRow, error: toolInsertError } = await input.supabase
        .from("ai_agent_tool_calls")
        .insert({
          run_id: runId,
          organization_id: input.organizationId,
          tool_name: tc.name,
          arguments: args,
          sensitive,
          status: sensitive ? "pending_approval" : "executed",
        })
        .select("id")
        .single();
      if (toolInsertError || !toolRow) {
        return {
          ok: false,
          error: "Failed to persist tool call",
          errorCode: "persist_failed",
          openaiConfigured: true,
          runId,
        };
      }

      if (sensitive) {
        const { data: approval, error: approvalInsertError } = await input.supabase
          .from("ai_agent_tool_approvals")
          .insert({
            organization_id: input.organizationId,
            run_id: runId,
            tool_call_id: (toolRow as { id: string }).id,
            tool_name: tc.name,
            arguments: args,
            status: "pending",
            requested_by: input.actorUserId,
          })
          .select("id")
          .single();
        if (approvalInsertError || !approval) {
          return {
            ok: false,
            error: "Failed to create approval request",
            errorCode: "persist_failed",
            openaiConfigured: true,
            runId,
          };
        }
        pendingApprovals.push((approval as { id: string }).id);
        const pendingResult = {
          status: "pending_approval",
          message: "Sensitive tool requires human approval before execution.",
        };
        messages.push({
          role: "tool",
          tool_call_id: tc.id,
          content: JSON.stringify(pendingResult),
        });
        await input.supabase.from("ai_agent_messages").insert({
          run_id: runId,
          organization_id: input.organizationId,
          role: "tool",
          content: JSON.stringify(pendingResult).slice(0, 16000),
        });
        continue;
      }

      const toolResult = await executeSafeTool({
        name: tc.name,
        args,
        organizationId: input.organizationId,
        supabase: input.supabase,
        knowledge: cfg.knowledge,
        actorUserId: input.actorUserId,
      });
      if (toolRow) {
        await input.supabase
          .from("ai_agent_tool_calls")
          .update({ result: toolResult })
          .eq("id", (toolRow as { id: string }).id);
      }

      messages.push({
        role: "tool",
        tool_call_id: tc.id,
        content: JSON.stringify(toolResult),
      });
      await input.supabase.from("ai_agent_messages").insert({
        run_id: runId,
        organization_id: input.organizationId,
        role: "tool",
        content: JSON.stringify(toolResult).slice(0, 16000),
      });
    }

    if (pendingApprovals.length > 0) {
      // Stop requesting more sensitive tools; model can still summarize on next round if budget allows
      if (round === maxRounds - 1) {
        finalReply =
          result.content?.trim() ||
          "Action requires human approval before sensitive tools can run.";
        break;
      }
    }
  }

  if (!finalReply) {
    finalReply = budgetExhaustedMidRun
      ? "Stopped early — monthly token budget would be exceeded by another model round."
      : "Completed with tool calls.";
  }

  const status =
    pendingApprovals.length > 0
      ? "awaiting_approval"
      : budgetExhaustedMidRun
        ? "completed"
        : "completed";
  const tokens = totalIn + totalOut;
  // Rough cost estimate micros using gpt-4o-mini ballpark ($0.15/$0.60 per 1M) — labeled estimated
  const estimatedMicros = estimatedCostMicros(totalIn, totalOut, env, model);

  const { error: runUpdateError } = await input.supabase
    .from("ai_agent_runs")
    .update({
      status,
      output_summary: finalReply.slice(0, 1000),
      input_tokens: totalIn,
      output_tokens: totalOut,
      completed_at: new Date().toISOString(),
      metadata: { pendingApprovals, budgetExhaustedMidRun },
    })
    .eq("id", runId);
  if (runUpdateError) {
    return {
      ok: false,
      error: "Failed to finalize agent run",
      errorCode: "persist_failed",
      openaiConfigured: true,
      runId,
    };
  }

  const { error: msgError } = await input.supabase.from("ai_agent_messages").insert({
    run_id: runId,
    organization_id: input.organizationId,
    role: "assistant",
    content: finalReply.slice(0, 16000),
  });
  if (msgError) {
    return {
      ok: false,
      error: "Failed to persist assistant message",
      errorCode: "persist_failed",
      openaiConfigured: true,
      runId,
    };
  }

  // Atomic budget consume — falls back to RMW only if RPC unavailable
  let budgetOk = false;
  if (typeof input.supabase.rpc === "function") {
    const { data: consumeRows, error: consumeError } = await input.supabase.rpc(
      "ai_agent_consume_tokens",
      {
        p_organization_id: input.organizationId,
        p_agent_key: input.agentKey,
        p_tokens: tokens,
        p_cost_micros: estimatedMicros,
      },
    );
    const row = Array.isArray(consumeRows) ? consumeRows[0] : consumeRows;
    budgetOk = !consumeError && Boolean(row?.ok);
  }
  if (!budgetOk) {
    const { error: budgetFallbackError } = await input.supabase
      .from("ai_agent_org_configs")
      .update({
        tokens_used_month: cfg.tokens_used_month + tokens,
        estimated_cost_micros: (cfg.estimated_cost_micros ?? 0) + estimatedMicros,
      })
      .eq("organization_id", input.organizationId)
      .eq("agent_key", input.agentKey);
    if (budgetFallbackError) {
      return {
        ok: false,
        error: "Failed to account token budget",
        errorCode: "persist_failed",
        openaiConfigured: true,
        runId,
      };
    }
  }

  const { error: auditError } = await input.supabase.from("ai_agent_audit_events").insert({
    organization_id: input.organizationId,
    agent_key: input.agentKey,
    actor_user_id: input.actorUserId,
    action: "agent_run",
    detail: { runId, status, tokens, pendingApprovals: pendingApprovals.length },
  });
  if (auditError) {
    return {
      ok: false,
      error: "Failed to write audit event",
      errorCode: "persist_failed",
      openaiConfigured: true,
      runId,
    };
  }

  return {
    ok: true,
    runId,
    reply: finalReply,
    status,
    usage: { inputTokens: totalIn, outputTokens: totalOut, model },
    pendingApprovals,
    openaiConfigured: true,
  };
}
