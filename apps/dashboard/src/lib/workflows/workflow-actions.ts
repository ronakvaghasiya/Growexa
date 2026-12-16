"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { can } from "@growexa/auth";
import { isFeatureEnabled } from "../feature-flags";
import { buildPrincipal } from "../nav";
import { createDashboardSupabase, dashboardSupabaseReady } from "../supabase";
import { requireDashboardWorkspace } from "../workspace";
import { buildRunIdempotencyKey, hashText, runLocalWorkflow } from "./engine";
import { runWorkflowSimulation } from "./interpreter";
import { emptyGraph, validateWorkflowGraph, type WorkflowGraph } from "./schema";
import { isOpenAiConfigured, structuredChat } from "../ai/openai";

function deny(path: string, code: string): never {
  redirect(`${path}?error=${code}`);
}

async function requireWorkflowManage(path: string) {
  if (!isFeatureEnabled("nativeWorkflowBuilderLive")) deny(path, "workflow_gated");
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

function parseGraph(raw: string): WorkflowGraph {
  if (!raw) return emptyGraph();
  try {
    return JSON.parse(raw) as WorkflowGraph;
  } catch {
    deny("/app/automation/builder", "invalid_graph_json");
  }
}

export async function saveWorkflowDraftAction(formData: FormData) {
  const { workspace, supabase } = await requireWorkflowManage("/app/automation/builder");
  const name = String(formData.get("name") ?? "").trim();
  if (!name || name.length > 160) deny("/app/automation/builder", "invalid_name");

  const graph = parseGraph(String(formData.get("graph") ?? ""));
  const valid = validateWorkflowGraph(graph);
  if (!valid.ok) deny("/app/automation/builder", valid.error);

  const orgId = workspace.active.organizationId;
  const existingId = String(formData.get("workflowId") ?? "").trim();

  if (existingId) {
    const { error } = await supabase
      .from("workflow_definitions")
      .update({ name, updated_at: new Date().toISOString() })
      .eq("id", existingId)
      .eq("organization_id", orgId);
    if (error) deny("/app/automation/builder", "persist_failed");

    const { data: def } = await supabase
      .from("workflow_definitions")
      .select("current_version")
      .eq("id", existingId)
      .single();
    const nextVersion = ((def as { current_version?: number } | null)?.current_version ?? 1) + 1;
    const { error: versionError } = await supabase.from("workflow_versions").insert({
      workflow_id: existingId,
      organization_id: orgId,
      version: nextVersion,
      graph,
      validation: { ok: true },
      created_by: workspace.userId,
    });
    if (versionError) deny("/app/automation/builder", "persist_failed");
    const { error: bumpError } = await supabase
      .from("workflow_definitions")
      .update({ current_version: nextVersion })
      .eq("id", existingId)
      .eq("organization_id", orgId);
    if (bumpError) deny("/app/automation/builder", "persist_failed");
  } else {
    const { data, error } = await supabase
      .from("workflow_definitions")
      .insert({
        organization_id: orgId,
        name,
        channel: "any",
        status: "draft",
        current_version: 1,
        created_by: workspace.userId,
      })
      .select("id")
      .single();
    if (error || !data) deny("/app/automation/builder", "persist_failed");
    const { error: versionError } = await supabase.from("workflow_versions").insert({
      workflow_id: (data as { id: string }).id,
      organization_id: orgId,
      version: 1,
      graph,
      validation: { ok: true },
      created_by: workspace.userId,
    });
    if (versionError) deny("/app/automation/builder", "persist_failed");
  }

  revalidatePath("/app/automation/builder");
  revalidatePath("/app/automation");
  redirect("/app/automation/builder?saved=1");
}

export async function runSimulationAction(formData: FormData) {
  const { workspace, supabase } = await requireWorkflowManage("/app/automation/builder");

  const channel =
    String(formData.get("channel") ?? "whatsapp") === "instagram" ? "instagram" : "whatsapp";
  const text = String(formData.get("text") ?? "hello").trim().slice(0, 500);
  const externalUser = String(formData.get("externalUser") ?? "sim_user").trim().slice(0, 120);
  const graph = parseGraph(String(formData.get("graph") ?? ""));

  const result = runWorkflowSimulation({
    graph,
    event: { channel, text, externalUser },
  });
  if (!result.ok) deny("/app/automation/builder", result.error);

  const orgId = workspace.active.organizationId;
  const workflowId = String(formData.get("workflowId") ?? "").trim() || null;
  let runId: string | null = null;

  if (workflowId) {
    const { data: run } = await supabase
      .from("workflow_runs")
      .insert({
        workflow_id: workflowId,
        organization_id: orgId,
        version: 1,
        mode: "simulation",
        trigger_event: { channel, text, externalUser },
        trace: result.trace,
        outcome: result.outcome,
        created_by: workspace.userId,
      })
      .select("id")
      .single();
    runId = (run as { id?: string } | null)?.id ?? null;
  }

  if (isFeatureEnabled("simulatedUnifiedInboxLive") && result.replyBody) {
    const { data: conv } = await supabase
      .from("sim_conversations")
      .insert({
        organization_id: orgId,
        channel,
        external_user: externalUser,
        status: "open",
        handover_state: result.handover ?? "bot",
        last_message_at: new Date().toISOString(),
      })
      .select("id")
      .single();
    if (conv) {
      const convId = (conv as { id: string }).id;
      const { error: simMsgError } = await supabase.from("sim_messages").insert([
        {
          conversation_id: convId,
          organization_id: orgId,
          direction: "inbound",
          body: text,
          simulated: true,
          workflow_run_id: runId,
        },
        {
          conversation_id: convId,
          organization_id: orgId,
          direction: "outbound",
          body: `[SIMULATED] ${result.replyBody}`,
          simulated: true,
          workflow_run_id: runId,
        },
      ]);
      if (simMsgError) deny("/app/automation/builder", "persist_failed");
    }
  }

  revalidatePath("/app/automation/builder");
  revalidatePath("/app/automation/inbox");
  redirect("/app/automation/builder?simulated=1");
}

export async function runLocalExecutionAction(formData: FormData) {
  const { workspace, supabase } = await requireWorkflowManage("/app/automation/builder");
  if (!isFeatureEnabled("localWorkflowExecutionLive")) {
    deny("/app/automation/builder", "local_exec_gated");
  }

  const channel =
    String(formData.get("channel") ?? "whatsapp") === "instagram" ? "instagram" : "whatsapp";
  const text = String(formData.get("text") ?? "hello").trim().slice(0, 500);
  const externalUser = String(formData.get("externalUser") ?? "local_user").trim().slice(0, 120);
  const graph = parseGraph(String(formData.get("graph") ?? ""));
  const workflowId = String(formData.get("workflowId") ?? "").trim();
  if (!workflowId) deny("/app/automation/builder", "workflow_required");

  const orgId = workspace.active.organizationId;
  const idempotencyKey = buildRunIdempotencyKey({
    workflowId,
    version: 1,
    externalUser,
    textHash: hashText(text),
  });

  const { data: existing } = await supabase
    .from("workflow_runs")
    .select("id")
    .eq("organization_id", orgId)
    .eq("idempotency_key", idempotencyKey)
    .maybeSingle();
  if (existing) {
    revalidatePath("/app/automation/builder");
    redirect("/app/automation/builder?local=idempotent");
  }

  const result = await runLocalWorkflow({
    graph,
    event: { channel, text, externalUser },
    mode: "local",
    maxRealDelayMs: 0,
    aiGenerate: isOpenAiConfigured()
      ? async (prompt) => {
          const out = await structuredChat(
            {
              system: "Return JSON {\"text\":\"...\"} for a short customer-facing reply. No fake claims.",
              user: prompt,
              maxOutputTokens: 400,
            },
            (raw) => {
              if (raw && typeof raw === "object" && typeof (raw as { text?: unknown }).text === "string") {
                return { text: (raw as { text: string }).text };
              }
              return null;
            },
          );
          return out.ok ? out.data.text : null;
        }
      : undefined,
  });
  if (!result.ok) deny("/app/automation/builder", result.error);

  const { data: run } = await supabase
    .from("workflow_runs")
    .insert({
      workflow_id: workflowId,
      organization_id: orgId,
      version: 1,
      mode: "local",
      trigger_event: { channel, text, externalUser },
      trace: result.trace,
      outcome: result.outcome,
      idempotency_key: idempotencyKey,
      attempt: 1,
      started_at: new Date().toISOString(),
      finished_at: new Date().toISOString(),
      created_by: workspace.userId,
    })
    .select("id")
    .single();

  const runId = (run as { id?: string } | null)?.id ?? null;

  if (isFeatureEnabled("simulatedUnifiedInboxLive") && result.replyBody) {
    const { data: conv } = await supabase
      .from("sim_conversations")
      .insert({
        organization_id: orgId,
        channel,
        external_user: externalUser,
        status: "open",
        handover_state: result.handover ?? "bot",
        tags: result.tags,
        last_message_at: new Date().toISOString(),
      })
      .select("id")
      .single();
    if (conv) {
      const convId = (conv as { id: string }).id;
      const { error: simMsgError } = await supabase.from("sim_messages").insert([
        {
          conversation_id: convId,
          organization_id: orgId,
          direction: "inbound",
          body: text,
          simulated: true,
          workflow_run_id: runId,
        },
        {
          conversation_id: convId,
          organization_id: orgId,
          direction: "outbound",
          body: `[LOCAL] ${result.replyBody}`,
          simulated: true,
          workflow_run_id: runId,
        },
      ]);
      if (simMsgError) deny("/app/automation/builder", "persist_failed");
    }
  }

  revalidatePath("/app/automation/builder");
  revalidatePath("/app/automation/inbox");
  redirect("/app/automation/builder?local=1");
}

export async function importWorkflowTemplateAction(formData: FormData) {
  const { workspace, supabase } = await requireWorkflowManage("/app/automation/templates");
  const templateId = String(formData.get("templateId") ?? "").trim();
  if (!templateId) deny("/app/automation/templates", "invalid_template");

  const { data: tpl } = await supabase
    .from("workflow_templates")
    .select("id, name, channel, graph")
    .eq("id", templateId)
    .maybeSingle();
  if (!tpl) deny("/app/automation/templates", "template_not_found");

  const row = tpl as { id: string; name: string; channel: string; graph: WorkflowGraph };
  const graph = row.graph;
  const valid = validateWorkflowGraph(graph);
  if (!valid.ok) deny("/app/automation/templates", valid.error);

  const { data, error } = await supabase
    .from("workflow_definitions")
    .insert({
      organization_id: workspace.active.organizationId,
      name: `${row.name} (from template)`.slice(0, 160),
      channel: row.channel === "instagram" || row.channel === "whatsapp" ? row.channel : "any",
      status: "draft",
      current_version: 1,
      created_by: workspace.userId,
    })
    .select("id")
    .single();
  if (error || !data) deny("/app/automation/templates", "persist_failed");

  const { error: versionError } = await supabase.from("workflow_versions").insert({
    workflow_id: (data as { id: string }).id,
    organization_id: workspace.active.organizationId,
    version: 1,
    graph,
    validation: { ok: true, fromTemplate: row.id },
    created_by: workspace.userId,
  });
  if (versionError) deny("/app/automation/templates", "persist_failed");

  revalidatePath("/app/automation");
  revalidatePath("/app/automation/builder");
  redirect(`/app/automation/builder?workflowId=${(data as { id: string }).id}&imported=1`);
}

export async function setWorkflowStatusAction(formData: FormData) {
  const { workspace, supabase } = await requireWorkflowManage("/app/automation");
  const workflowId = String(formData.get("workflowId") ?? "").trim();
  const status = String(formData.get("status") ?? "").trim();
  if (!workflowId || !["draft", "active", "paused", "archived"].includes(status)) {
    deny("/app/automation", "invalid_status");
  }
  const { error } = await supabase
    .from("workflow_definitions")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", workflowId)
    .eq("organization_id", workspace.active.organizationId);
  if (error) deny("/app/automation", "persist_failed");
  revalidatePath("/app/automation");
  redirect("/app/automation?status=1");
}

export async function postSimulatedInboundAction(formData: FormData) {
  if (!isFeatureEnabled("simulatedUnifiedInboxLive")) {
    deny("/app/automation/inbox", "inbox_gated");
  }
  const workspace = await requireDashboardWorkspace("/app/automation/inbox");
  if (!dashboardSupabaseReady()) deny("/app/automation/inbox", "supabase_unconfigured");

  const channelRaw = String(formData.get("channel") ?? "whatsapp");
  const channel =
    channelRaw === "instagram" ? "instagram" : channelRaw === "website" ? "website" : "whatsapp";
  const text = String(formData.get("text") ?? "").trim();
  const externalUser = String(formData.get("externalUser") ?? "sim_user").trim();
  if (!text) deny("/app/automation/inbox", "empty_message");

  const simChannel = channel === "website" ? "whatsapp" : channel;
  const result = runWorkflowSimulation({
    graph: emptyGraph(),
    event: { channel: simChannel, text, externalUser },
  });
  if (!result.ok) deny("/app/automation/inbox", result.error);

  const supabase = await createDashboardSupabase();
  const orgId = workspace.active.organizationId;
  const { data: conv } = await supabase
    .from("sim_conversations")
    .insert({
      organization_id: orgId,
      channel,
      external_user: externalUser,
      status: "open",
      handover_state: result.handover ?? "bot",
      last_message_at: new Date().toISOString(),
    })
    .select("id")
    .single();

  if (conv) {
    const convId = (conv as { id: string }).id;
    const rows: Array<{
      conversation_id: string;
      organization_id: string;
      direction: "inbound" | "outbound";
      body: string;
      simulated: boolean;
    }> = [
      {
        conversation_id: convId,
        organization_id: orgId,
        direction: "inbound",
        body: text,
        simulated: true,
      },
    ];
    if (result.replyBody) {
      rows.push({
        conversation_id: convId,
        organization_id: orgId,
        direction: "outbound",
        body: `[SIMULATED] ${result.replyBody}`,
        simulated: true,
      });
    }
    const { error: simMsgError } = await supabase.from("sim_messages").insert(rows);
    if (simMsgError) deny("/app/automation/inbox", "persist_failed");
  }

  revalidatePath("/app/automation/inbox");
  redirect("/app/automation/inbox?posted=1");
}
