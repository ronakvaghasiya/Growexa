"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { can } from "@growexa/auth";
import { disconnectInstagramAccount } from "./disconnect";
import { validateAutomationRule, type AutomationTrigger } from "./rules";
import { validateReplyTemplate } from "./templates";
import { buildPrincipal } from "@/lib/nav";
import { requireDashboardWorkspace } from "@/lib/workspace";
import { createDashboardSupabase } from "@/lib/supabase";

function deny(path: string, code: string): never {
  redirect(`${path}?error=${code}`);
}

async function requireIgManage(nextPath: string) {
  const workspace = await requireDashboardWorkspace(nextPath);
  const principal = buildPrincipal({
    orgRole: workspace.active.role,
    selfServeRole: workspace.active.organization.orgType,
    emailVerified: workspace.emailVerified,
  });
  if (!can(principal, "org:manage")) deny(nextPath, "forbidden");
  const supabase = await createDashboardSupabase();
  return { workspace, supabase, principal };
}

export async function createIgReplyTemplateAction(formData: FormData) {
  const { workspace, supabase } = await requireIgManage("/app/automation");
  const validated = validateReplyTemplate({
    organizationId: workspace.active.organizationId,
    name: String(formData.get("name") ?? ""),
    body: String(formData.get("body") ?? ""),
  });
  if (!validated.ok) deny("/app/automation", validated.errorCode);

  const { error } = await supabase.from("ig_reply_templates").insert({
    organization_id: workspace.active.organizationId,
    name: validated.name,
    body: validated.body,
    variables: validated.variables,
    enabled: true,
    created_by: workspace.userId,
  });
  if (error) deny("/app/automation", "template_persist_failed");
  revalidatePath("/app/automation");
  redirect("/app/automation?template=1");
}

export async function createIgAutomationRuleAction(formData: FormData) {
  const { workspace, supabase } = await requireIgManage("/app/automation");
  const keywordsRaw = String(formData.get("keywords") ?? "");
  const keywords = keywordsRaw
    .split(",")
    .map((k) => k.trim())
    .filter(Boolean);
  const triggerRaw = String(formData.get("trigger_type") ?? "");
  const validated = validateAutomationRule({
    organizationId: workspace.active.organizationId,
    name: String(formData.get("name") ?? ""),
    triggerType: triggerRaw as AutomationTrigger,
    keywords,
    replyBody: String(formData.get("reply_body") ?? "") || null,
    templateId: String(formData.get("template_id") ?? "") || null,
    priority: Number(formData.get("priority") ?? 100),
    enabled: formData.get("enabled") === "on",
    igAccountId: String(formData.get("ig_account_id") ?? "") || null,
  });
  if (!validated.ok) deny("/app/automation", validated.errorCode);

  const { error } = await supabase.from("ig_automation_rules").insert({
    organization_id: validated.rule.organizationId,
    ig_account_id: validated.rule.igAccountId,
    name: validated.rule.name,
    trigger_type: validated.rule.triggerType,
    keywords: validated.rule.keywords,
    conditions: validated.rule.conditions,
    template_id: validated.rule.templateId,
    reply_body: validated.rule.replyBody,
    priority: validated.rule.priority,
    enabled: validated.rule.enabled,
    created_by: workspace.userId,
  });
  if (error) deny("/app/automation", "rule_persist_failed");
  revalidatePath("/app/automation");
  redirect("/app/automation?rule=1");
}

export async function toggleIgAutomationRuleAction(formData: FormData) {
  const { workspace, supabase } = await requireIgManage("/app/automation");
  const id = String(formData.get("id") ?? "");
  const enabled = formData.get("enabled") === "true";
  if (!id) deny("/app/automation", "rule_id_required");

  const { error } = await supabase
    .from("ig_automation_rules")
    .update({ enabled })
    .eq("id", id)
    .eq("organization_id", workspace.active.organizationId);
  if (error) deny("/app/automation", "rule_update_failed");
  revalidatePath("/app/automation");
  redirect("/app/automation");
}

export async function disconnectIgAccountAction(formData: FormData) {
  const { workspace, supabase } = await requireIgManage("/app/settings/connected-accounts");
  const igUserId = String(formData.get("ig_user_id") ?? "");
  if (!igUserId) deny("/app/settings/connected-accounts", "ig_user_required");

  const { data: account } = await supabase
    .from("ig_accounts")
    .select(
      "id, organization_id, ig_user_id, status, scopes, token_ciphertext, token_iv, token_tag, token_expires_at",
    )
    .eq("organization_id", workspace.active.organizationId)
    .eq("ig_user_id", igUserId)
    .maybeSingle();

  if (!account) {
    // Idempotent success
    redirect("/app/settings/connected-accounts?disconnected=1");
  }

  const result = disconnectInstagramAccount({
    account: {
      organizationId: account.organization_id,
      igUserId: account.ig_user_id,
      status: account.status,
      scopes: account.scopes ?? [],
      encrypted:
        account.token_ciphertext && account.token_iv && account.token_tag
          ? {
              ciphertext: account.token_ciphertext,
              iv: account.token_iv,
              tag: account.token_tag,
            }
          : null,
      expiresAt: account.token_expires_at ? new Date(account.token_expires_at).getTime() : null,
      refreshLockUntil: null,
    },
    rules: [],
  });

  const { error: wipeError } = await supabase
    .from("ig_accounts")
    .update({
      status: "disconnected",
      token_ciphertext: null,
      token_iv: null,
      token_tag: null,
      token_expires_at: null,
      scopes: [],
      disconnected_at: new Date().toISOString(),
    })
    .eq("id", account.id)
    .eq("organization_id", workspace.active.organizationId);
  if (wipeError) deny("/app/settings/connected-accounts", "persist_failed");

  const { error: rulesError } = await supabase
    .from("ig_automation_rules")
    .update({ enabled: false })
    .eq("organization_id", workspace.active.organizationId)
    .eq("ig_account_id", account.id);
  if (rulesError) deny("/app/settings/connected-accounts", "persist_failed");

  void result;
  revalidatePath("/app/settings/connected-accounts");
  revalidatePath("/app/automation");
  redirect("/app/settings/connected-accounts?disconnected=1");
}
