"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { can } from "@growexa/auth";
import { isOpenAiConfigured, redactText } from "../ai/openai";
import { buildPrincipal } from "../nav";
import { studioFeatureKey, wouldExceedTokenCap } from "./cost-monitor";
import { getUsageMonitor } from "./studio-data";
import { runStudioGenerator } from "./generators";
import { requireStudioGenerate, requireStudioAccess } from "./studio-auth";
import {
  getStudioTool,
  isStudioLanguage,
  STUDIO_TOOL_IDS,
  type StudioToolId,
} from "./tools";

function deny(path: string, code: string): never {
  redirect(`${path}?error=${encodeURIComponent(code)}`);
}

function formFields(formData: FormData, keys: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const k of keys) {
    out[k] = String(formData.get(k) ?? "").trim();
  }
  return out;
}

function toolFields(tool: StudioToolId, formData: FormData): Record<string, string> {
  switch (tool) {
    case "caption":
      return formFields(formData, ["topic", "audience", "tone", "platform"]);
    case "reel_script":
      return formFields(formData, ["brief", "durationSeconds"]);
    case "hashtags":
      return formFields(formData, ["niche", "platform"]);
    case "content_ideas":
      return formFields(formData, ["brief", "audience"]);
    case "content_calendar":
      return formFields(formData, [
        "objective",
        "channels",
        "frequency",
        "startDate",
        "endDate",
        "timezone",
      ]);
    case "ugc_script":
      return formFields(formData, ["brief", "product"]);
    case "campaign_plan":
      return formFields(formData, ["objective", "audience", "budget"]);
    case "ad_copy":
      return formFields(formData, ["offer", "channel", "audience"]);
  }
}

export async function generateStudioContentAction(formData: FormData) {
  const toolRaw = String(formData.get("tool") ?? "");
  if (!(STUDIO_TOOL_IDS as readonly string[]).includes(toolRaw)) {
    deny("/app/creator/studio", "validation");
  }
  const tool = toolRaw as StudioToolId;
  const meta = getStudioTool(tool)!;
  const path = meta.href;
  const { workspace, supabase } = await requireStudioGenerate(path);
  const orgId = workspace.active.organizationId;

  const languageRaw = String(formData.get("language") ?? "en");
  if (!isStudioLanguage(languageRaw)) deny(path, "validation");
  const fields = toolFields(tool, formData);
  const idempotencyKey = String(formData.get("idempotency_key") ?? "").trim() || crypto.randomUUID();

  if (!isOpenAiConfigured()) deny(path, "ai_gated");

  const usage = await getUsageMonitor(orgId);
  if (usage.available && wouldExceedTokenCap(usage.snapshot, meta.maxOutputTokens, meta.maxOutputTokens)) {
    deny(path, "token_cap");
  }

  const { data: reserveRows, error: reserveError } = await supabase.rpc("ai_credit_reserve", {
    p_organization_id: orgId,
    p_amount: meta.creditCost,
    p_idempotency_key: `reserve:${idempotencyKey}`,
    p_actor: workspace.userId,
  });

  if (reserveError) deny(path, "credits_backend_unavailable");
  const reserve = Array.isArray(reserveRows) ? reserveRows[0] : reserveRows;
  if (!reserve?.ok) {
    deny(path, String(reserve?.error_code ?? "insufficient_balance"));
  }

  const reservationId = String(reserve.reservation_id);

  const result = await runStudioGenerator({
    tool,
    language: languageRaw,
    fields,
  });

  const { error: usageError } = await supabase.from("ai_usage_events").insert({
    organization_id: orgId,
    actor_user_id: workspace.userId,
    feature: studioFeatureKey(tool),
    model: result.ok ? result.usage.model : null,
    input_tokens: result.ok ? result.usage.inputTokens : null,
    output_tokens: result.ok ? result.usage.outputTokens : null,
    status: result.ok ? "ok" : result.errorCode,
    error_code: result.ok ? null : result.errorCode,
  });
  if (usageError) deny(path, "persist_failed");

  if (!result.ok) {
    const { error: releaseError } = await supabase.rpc("ai_credit_release", {
      p_organization_id: orgId,
      p_reservation_id: reservationId,
      p_idempotency_key: `release:${idempotencyKey}`,
      p_actor: workspace.userId,
    });
    if (releaseError) deny(path, "credits_backend_unavailable");

    const { error: errGenError } = await supabase.from("ai_generations").insert({
      organization_id: orgId,
      actor_user_id: workspace.userId,
      tool,
      language: languageRaw,
      prompt_summary: redactText(Object.values(fields).join(" · "), 240),
      output_json: {},
      status: "error",
      error_code: result.errorCode,
      credit_cost: 0,
      reservation_id: reservationId,
    });
    if (errGenError) deny(path, "persist_failed");

    deny(path, result.gated ? "ai_gated" : `ai_${result.errorCode}`);
  }

  const { error: settleError } = await supabase.rpc("ai_credit_settle", {
    p_organization_id: orgId,
    p_reservation_id: reservationId,
    p_idempotency_key: `settle:${idempotencyKey}`,
    p_actor: workspace.userId,
  });
  if (settleError) deny(path, "credits_backend_unavailable");

  const { data: generation, error: genError } = await supabase
    .from("ai_generations")
    .insert({
      organization_id: orgId,
      actor_user_id: workspace.userId,
      tool,
      language: languageRaw,
      prompt_summary: redactText(Object.values(fields).join(" · "), 240),
      output_json: result.data,
      model: result.usage.model,
      input_tokens: result.usage.inputTokens,
      output_tokens: result.usage.outputTokens,
      credit_cost: meta.creditCost,
      status: "ok",
      reservation_id: reservationId,
    })
    .select("id")
    .single();

  if (genError || !generation) deny(path, "persist_failed");

  revalidatePath("/app/creator/studio");
  revalidatePath("/app/creator/studio/history");
  revalidatePath("/app/creator/studio/usage");
  revalidatePath(path);
  redirect(`${path}?generation=${generation.id}`);
}

export async function updateGenerationOutputAction(formData: FormData) {
  const id = String(formData.get("generation_id") ?? "");
  const raw = String(formData.get("output_json") ?? "");
  const { workspace, supabase } = await requireStudioGenerate("/app/creator/studio/history");
  const orgId = workspace.active.organizationId;

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    deny("/app/creator/studio/history", "validation");
  }

  const { error } = await supabase
    .from("ai_generations")
    .update({ output_json: parsed })
    .eq("id", id)
    .eq("organization_id", orgId)
    .is("deleted_at", null);

  if (error) deny("/app/creator/studio/history", "update_failed");
  revalidatePath("/app/creator/studio/history");
  redirect(`/app/creator/studio/history?updated=${id}`);
}

export async function deleteGenerationAction(formData: FormData) {
  const id = String(formData.get("generation_id") ?? "");
  const { workspace, supabase } = await requireStudioAccess("/app/creator/studio/history");
  const orgId = workspace.active.organizationId;

  const principal = buildPrincipal({
    orgRole: workspace.active.role,
    selfServeRole: workspace.active.organization.orgType,
    emailVerified: workspace.emailVerified,
  });

  // Soft-delete for members; hard retention still applies
  if (!can(principal, "studio:generate") && !can(principal, "org:manage")) {
    redirect("/app/forbidden");
  }

  const { error } = await supabase
    .from("ai_generations")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .eq("organization_id", orgId)
    .is("deleted_at", null);

  if (error) deny("/app/creator/studio/history", "delete_failed");
  revalidatePath("/app/creator/studio/history");
  redirect("/app/creator/studio/history?deleted=1");
}

export async function grantPilotCreditsAction(formData: FormData) {
  const amount = Number(formData.get("amount") ?? "0");
  const { workspace, supabase } = await requireStudioGenerate("/app/creator/studio/usage");
  const principal = buildPrincipal({
    orgRole: workspace.active.role,
    selfServeRole: workspace.active.organization.orgType,
    emailVerified: workspace.emailVerified,
  });
  if (!can(principal, "org:manage")) redirect("/app/forbidden");
  if (!Number.isInteger(amount) || amount <= 0 || amount > 500) {
    deny("/app/creator/studio/usage", "validation");
  }

  const { data, error } = await supabase.rpc("ai_credit_grant", {
    p_organization_id: workspace.active.organizationId,
    p_amount: amount,
    p_idempotency_key: `grant:${workspace.active.organizationId}:${Date.now()}`,
    p_actor: workspace.userId,
  });

  if (error) deny("/app/creator/studio/usage", "credits_backend_unavailable");
  const row = Array.isArray(data) ? data[0] : data;
  if (!row?.ok) deny("/app/creator/studio/usage", String(row?.error_code ?? "grant_failed"));

  revalidatePath("/app/creator/studio");
  revalidatePath("/app/creator/studio/usage");
  redirect("/app/creator/studio/usage?granted=1");
}
