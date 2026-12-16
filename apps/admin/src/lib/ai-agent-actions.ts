"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ADMIN_FEATURE_FLAGS } from "./feature-flags";
import { requireAdminSession } from "./session";
import { createAdminSupabase, adminSupabaseReady } from "./supabase";

function fail(code: string): never {
  redirect(`/admin/ai-agents?error=${code}`);
}

export async function updatePlatformAgentControlAction(formData: FormData) {
  const session = await requireAdminSession("admin:settings:write");
  if (!ADMIN_FEATURE_FLAGS.aiAgentsControlLive) fail("gated");
  if (!adminSupabaseReady()) fail("supabase_unconfigured");

  const agentKey = String(formData.get("agentKey") ?? "");
  if (!["sales", "support", "onboarding"].includes(agentKey)) fail("invalid_agent");

  const globallyEnabled = String(formData.get("globallyEnabled") ?? "") === "1";
  const forcedModel = String(formData.get("forcedModel") ?? "").trim().slice(0, 80) || null;
  const maxBudgetRaw = String(formData.get("maxMonthlyTokenBudget") ?? "").trim();
  const maxMonthlyTokenBudget = maxBudgetRaw ? Math.max(0, Number(maxBudgetRaw) || 0) : null;
  const notes = String(formData.get("notes") ?? "").slice(0, 2000);

  const supabase = await createAdminSupabase();

  const { error } = await supabase.from("ai_agent_platform_controls").upsert({
    agent_key: agentKey,
    globally_enabled: globallyEnabled,
    forced_model: forcedModel,
    max_monthly_token_budget: maxMonthlyTokenBudget,
    notes,
    updated_by: session.userId,
    updated_at: new Date().toISOString(),
  });
  if (error) fail("persist_failed");

  const { error: auditError } = await supabase.from("ai_agent_audit_events").insert({
    organization_id: null,
    agent_key: agentKey,
    actor_user_id: session.userId,
    action: "platform_control_updated",
    detail: { globallyEnabled, forcedModel, maxMonthlyTokenBudget },
  });
  if (auditError) fail("audit_persist_failed");

  revalidatePath("/admin/ai-agents");
  redirect("/admin/ai-agents?saved=1");
}
