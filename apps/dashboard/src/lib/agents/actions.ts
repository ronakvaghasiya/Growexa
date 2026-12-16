"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { can } from "@growexa/auth";
import { BUILTIN_AGENTS, isSensitiveTool, type AgentKey } from "@growexa/ai";
import { isFeatureEnabled } from "../feature-flags";
import { buildPrincipal } from "../nav";
import { createDashboardSupabase, dashboardSupabaseReady } from "../supabase";
import { requireDashboardWorkspace } from "../workspace";
import { executeApprovedSensitiveTool, runAgentTurn } from "./runtime";

const AGENT_KEYS = new Set<AgentKey>(["sales", "support", "onboarding"]);

function deny(path: string, code: string): never {
  redirect(`${path}?error=${code}`);
}

function parseAgentKey(raw: string): AgentKey | null {
  return AGENT_KEYS.has(raw as AgentKey) ? (raw as AgentKey) : null;
}

async function requireAgentManage(path: string) {
  if (!isFeatureEnabled("aiAgentsLive")) deny(path, "agents_gated");
  const workspace = await requireDashboardWorkspace(path);
  const principal = buildPrincipal({
    orgRole: workspace.active.role,
    selfServeRole: workspace.active.organization.orgType,
    emailVerified: workspace.emailVerified,
  });
  if (!can(principal, "org:manage")) deny(path, "forbidden");
  if (!dashboardSupabaseReady()) deny(path, "supabase_unconfigured");
  const supabase = await createDashboardSupabase();
  return { workspace, supabase };
}

export async function upsertAgentConfigAction(formData: FormData) {
  const agentKeyEarly = parseAgentKey(String(formData.get("agentKey") ?? ""));
  const path = agentKeyEarly ? `/app/agents/${agentKeyEarly}` : "/app/agents";
  const { workspace, supabase } = await requireAgentManage(path);
  const agentKey = agentKeyEarly;
  if (!agentKey) deny(path, "invalid_agent");

  const builtin = BUILTIN_AGENTS.find((a) => a.key === agentKey)!;
  const active = String(formData.get("active") ?? "") === "1";
  const paused = String(formData.get("paused") ?? "") === "1";
  const model = String(formData.get("model") ?? builtin.defaultModel).trim().slice(0, 80) || builtin.defaultModel;
  const instructions = String(formData.get("instructions") ?? "").slice(0, 16000);
  const knowledge = String(formData.get("knowledge") ?? "").slice(0, 24000);
  const budget = Math.max(
    0,
    Math.min(Number(formData.get("monthlyTokenBudget") ?? builtin.defaultMonthlyTokenBudget) || 0, 10_000_000),
  );
  const builtinNames = new Set(builtin.tools.map((t) => t.name));
  const toolsRaw = String(formData.get("enabledTools") ?? "");
  const fromCsv = toolsRaw
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
  const fromChecks = formData
    .getAll("enabledTool")
    .map((v) => String(v).trim())
    .filter(Boolean);
  const enabledTools = [...new Set([...fromCsv, ...fromChecks])]
    .filter((name) => builtinNames.has(name))
    .slice(0, 40);

  const { error } = await supabase.from("ai_agent_org_configs").upsert(
    {
      organization_id: workspace.active.organizationId,
      agent_key: agentKey,
      active,
      paused,
      model,
      instructions: instructions || builtin.defaultInstructions,
      knowledge: knowledge || builtin.defaultKnowledge,
      enabled_tools: enabledTools.length ? enabledTools : builtin.tools.map((t) => t.name),
      monthly_token_budget: budget,
      updated_by: workspace.userId,
    },
    { onConflict: "organization_id,agent_key" },
  );
  if (error) deny(path, "persist_failed");

  const { error: auditError } = await supabase.from("ai_agent_audit_events").insert({
    organization_id: workspace.active.organizationId,
    agent_key: agentKey,
    actor_user_id: workspace.userId,
    action: active ? "agent_activated" : "agent_config_updated",
    detail: { paused, model, budget },
  });
  if (auditError) deny(path, "audit_persist_failed");

  revalidatePath("/app/agents");
  revalidatePath(`/app/agents/${agentKey}`);
  redirect(`/app/agents/${agentKey}?saved=1`);
}

export async function runAgentAction(formData: FormData) {
  const agentKey = parseAgentKey(String(formData.get("agentKey") ?? ""));
  const path = agentKey ? `/app/agents/${agentKey}` : "/app/agents";
  const { workspace, supabase } = await requireAgentManage(path);
  if (!agentKey) deny(path, "invalid_agent");

  const message = String(formData.get("message") ?? "").trim();
  if (!message || message.length > 8000) deny(path, "invalid_message");

  const result = await runAgentTurn({
    organizationId: workspace.active.organizationId,
    agentKey,
    userMessage: message,
    actorUserId: workspace.userId,
    supabase: supabase as never,
  });

  revalidatePath(path);
  if (!result.ok) {
    deny(path, result.errorCode);
  }
  redirect(`${path}?run=${result.runId}`);
}

export async function reviewToolApprovalAction(formData: FormData) {
  const path = "/app/agents/approvals";
  const { workspace, supabase } = await requireAgentManage(path);
  const approvalId = String(formData.get("approvalId") ?? "");
  const decision = String(formData.get("decision") ?? "");
  const note = String(formData.get("note") ?? "").slice(0, 500);
  if (!approvalId || (decision !== "approved" && decision !== "rejected")) {
    deny(path, "invalid_approval");
  }

  const { data: row } = await supabase
    .from("ai_agent_tool_approvals")
    .select("id, status, tool_call_id, tool_name, arguments")
    .eq("id", approvalId)
    .eq("organization_id", workspace.active.organizationId)
    .maybeSingle();
  if (!row || (row as { status: string }).status !== "pending") {
    deny(path, "approval_not_found");
  }

  const toolName = (row as { tool_name: string }).tool_name;
  const toolArgs = ((row as { arguments?: Record<string, unknown> }).arguments ??
    {}) as Record<string, unknown>;
  const toolCallId = (row as { tool_call_id?: string | null }).tool_call_id;

  let executionResult: Record<string, unknown> = {
    approved: decision === "approved",
    note: note || null,
    executed: false,
  };

  if (decision === "approved" && isSensitiveTool(toolName)) {
    executionResult = await executeApprovedSensitiveTool({
      name: toolName,
      args: toolArgs,
      organizationId: workspace.active.organizationId,
      supabase: supabase as never,
      actorUserId: workspace.userId,
    });
  } else if (decision === "rejected") {
    executionResult = {
      approved: false,
      rejected: true,
      note: note || null,
      executed: false,
    };
  }

  const { error: approvalError } = await supabase
    .from("ai_agent_tool_approvals")
    .update({
      status: decision,
      reviewed_by: workspace.userId,
      review_note: note || null,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", approvalId)
    .eq("organization_id", workspace.active.organizationId);
  if (approvalError) deny(path, "persist_failed");

  if (toolCallId) {
    const executed = executionResult.executed === true;
    const { error: toolCallError } = await supabase
      .from("ai_agent_tool_calls")
      .update({
        status: decision === "rejected" ? "rejected" : executed ? "executed" : "failed",
        result: {
          ...executionResult,
          liveMetaSend: false,
          honesty:
            "Local/simulated side effects only after human approval — Meta/WhatsApp live send blocked",
        },
      })
      .eq("id", toolCallId)
      .eq("organization_id", workspace.active.organizationId);
    if (toolCallError) deny(path, "persist_failed");
  }

  const { error: auditError } = await supabase.from("ai_agent_audit_events").insert({
    organization_id: workspace.active.organizationId,
    actor_user_id: workspace.userId,
    action: `tool_approval_${decision}`,
    detail: {
      approvalId,
      tool: toolName,
      executed: executionResult.executed === true,
      liveMetaSend: false,
    },
  });
  if (auditError) deny(path, "persist_failed");

  revalidatePath(path);
  revalidatePath("/app/agents");
  revalidatePath("/app/automation/inbox");
  redirect(
    `${path}?reviewed=1${executionResult.executed === true ? "&executed=1" : ""}`,
  );
}
