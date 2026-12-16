"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { can } from "@growexa/auth";
import { ingestKnowledgeDocument, softDeleteKnowledgeDoc } from "./knowledge";
import { validateWaTemplate } from "./templates";
import { recordOptIn, recordOptOut, normalizeWaUserId } from "./consent";
import { transitionHandover } from "./handover";
import { disconnectWhatsAppAccount } from "./disconnect";
import { buildPrincipal } from "@/lib/nav";
import { requireDashboardWorkspace } from "@/lib/workspace";
import { createDashboardSupabase } from "@/lib/supabase";

function deny(path: string, code: string): never {
  redirect(`${path}?error=${code}`);
}

async function requireWaManage(nextPath: string) {
  const workspace = await requireDashboardWorkspace(nextPath);
  const principal = buildPrincipal({
    orgRole: workspace.active.role,
    selfServeRole: workspace.active.organization.orgType,
    emailVerified: workspace.emailVerified,
  });
  if (!can(principal, "org:manage")) deny(nextPath, "forbidden");
  const supabase = await createDashboardSupabase();
  return { workspace, supabase };
}

export async function createWaTemplateAction(formData: FormData) {
  const { workspace, supabase } = await requireWaManage("/app/automation");
  const validated = validateWaTemplate({
    organizationId: workspace.active.organizationId,
    name: String(formData.get("name") ?? ""),
    language: String(formData.get("language") ?? "en"),
    category: String(formData.get("category") ?? "utility"),
    body: String(formData.get("body") ?? ""),
    providerStatus: "pending",
  });
  if (!validated.ok) deny("/app/automation", validated.errorCode);

  const { error } = await supabase.from("wa_templates").insert({
    organization_id: workspace.active.organizationId,
    name: validated.name,
    language: validated.language,
    category: validated.category,
    body: validated.body,
    variables: validated.variables,
    provider_status: validated.providerStatus,
    enabled: validated.enabled,
    created_by: workspace.userId,
  });
  if (error) deny("/app/automation", "template_persist_failed");
  revalidatePath("/app/automation");
  redirect("/app/automation?wa_template=1");
}

export async function ingestWaKnowledgeAction(formData: FormData) {
  const { workspace, supabase } = await requireWaManage("/app/automation");
  const ingested = ingestKnowledgeDocument({
    organizationId: workspace.active.organizationId,
    title: String(formData.get("title") ?? ""),
    content: String(formData.get("content") ?? ""),
    mimeType: String(formData.get("mime_type") ?? "text/plain"),
  });
  if (!ingested.ok) deny("/app/automation", ingested.errorCode);

  const { error } = await supabase.from("wa_knowledge_docs").insert({
    organization_id: ingested.doc.organizationId,
    title: ingested.doc.title,
    content: ingested.doc.content,
    content_hash: ingested.doc.contentHash,
    mime_type: ingested.doc.mimeType,
    byte_size: ingested.doc.byteSize,
    created_by: workspace.userId,
  });
  if (error) deny("/app/automation", "kb_persist_failed");
  revalidatePath("/app/automation");
  redirect("/app/automation?wa_kb=1");
}

export async function deleteWaKnowledgeAction(formData: FormData) {
  const { workspace, supabase } = await requireWaManage("/app/automation");
  const id = String(formData.get("id") ?? "");
  if (!id) deny("/app/automation", "kb_id_required");

  const { data: existing } = await supabase
    .from("wa_knowledge_docs")
    .select("id, organization_id, title, content, content_hash, mime_type, byte_size, deleted_at")
    .eq("id", id)
    .eq("organization_id", workspace.active.organizationId)
    .maybeSingle();

  if (!existing) deny("/app/automation", "kb_not_found");

  const deleted = softDeleteKnowledgeDoc({
    id: existing.id,
    organizationId: existing.organization_id,
    title: existing.title,
    content: existing.content,
    contentHash: existing.content_hash,
    mimeType: existing.mime_type,
    byteSize: existing.byte_size,
    deletedAt: existing.deleted_at ? new Date(existing.deleted_at).getTime() : null,
  });

  const { error } = await supabase
    .from("wa_knowledge_docs")
    .update({
      content: deleted.content,
      deleted_at: new Date(deleted.deletedAt!).toISOString(),
      byte_size: deleted.byteSize,
    })
    .eq("id", id)
    .eq("organization_id", workspace.active.organizationId);
  if (error) deny("/app/automation", "kb_delete_failed");
  revalidatePath("/app/automation");
  redirect("/app/automation?wa_kb_deleted=1");
}

export async function recordWaConsentAction(formData: FormData) {
  const { workspace, supabase } = await requireWaManage("/app/automation");
  const waUserId = normalizeWaUserId(String(formData.get("wa_user_id") ?? ""));
  const action = String(formData.get("action") ?? "opt_in");
  const source = String(formData.get("source") ?? "manual");
  const evidence = String(formData.get("evidence") ?? "") || null;

  const result =
    action === "opt_out"
      ? recordOptOut({
          organizationId: workspace.active.organizationId,
          waUserId,
          source,
          evidence,
        })
      : recordOptIn({
          organizationId: workspace.active.organizationId,
          waUserId,
          source,
          evidence,
        });
  if (!result.ok) deny("/app/automation", result.errorCode);

  const { error } = await supabase.from("wa_consent").upsert(
    {
      organization_id: result.record.organizationId,
      wa_user_id: result.record.waUserId,
      status: result.record.status,
      source: result.record.source,
      evidence: result.record.evidence,
      opted_in_at: result.record.optedInAt
        ? new Date(result.record.optedInAt).toISOString()
        : null,
      opted_out_at: result.record.optedOutAt
        ? new Date(result.record.optedOutAt).toISOString()
        : null,
    },
    { onConflict: "organization_id,wa_user_id" },
  );
  if (error) deny("/app/automation", "consent_persist_failed");
  revalidatePath("/app/automation");
  redirect("/app/automation?wa_consent=1");
}

export async function handoverWaConversationAction(formData: FormData) {
  const { workspace, supabase } = await requireWaManage("/app/automation");
  const conversationId = String(formData.get("conversation_id") ?? "");
  const toState = String(formData.get("to_state") ?? "human") as
    | "bot"
    | "queued"
    | "human"
    | "resolved";
  const reason = String(formData.get("reason") ?? "") || null;
  if (!conversationId) deny("/app/automation", "conversation_required");

  const { data: conv } = await supabase
    .from("wa_conversations")
    .select("id, organization_id, handover_state, assigned_agent_id")
    .eq("id", conversationId)
    .eq("organization_id", workspace.active.organizationId)
    .maybeSingle();
  if (!conv) deny("/app/automation", "conversation_not_found");

  const result = transitionHandover({
    conversation: {
      conversationId: conv.id,
      organizationId: conv.organization_id,
      handoverState: conv.handover_state,
      assignedAgentId: conv.assigned_agent_id,
    },
    toState,
    actorUserId: workspace.userId,
    reason,
    assignedAgentId: workspace.userId,
  });
  if (!result.ok) deny("/app/automation", result.errorCode);

  const { error: updErr } = await supabase
    .from("wa_conversations")
    .update({
      handover_state: result.conversation.handoverState,
      assigned_agent_id: result.conversation.assignedAgentId,
    })
    .eq("id", conversationId)
    .eq("organization_id", workspace.active.organizationId);
  if (updErr) deny("/app/automation", "handover_update_failed");

  const { error: auditError } = await supabase.from("wa_handover_audits").insert({
    organization_id: result.audit.organizationId,
    conversation_id: result.audit.conversationId,
    actor_user_id: result.audit.actorUserId,
    from_state: result.audit.fromState,
    to_state: result.audit.toState,
    reason: result.audit.reason,
  });
  if (auditError) deny("/app/automation", "persist_failed");

  revalidatePath("/app/automation");
  redirect("/app/automation?wa_handover=1");
}

export async function disconnectWaAccountAction(formData: FormData) {
  const { workspace, supabase } = await requireWaManage("/app/settings/connected-accounts");
  const phoneNumberId = String(formData.get("phone_number_id") ?? "");
  if (!phoneNumberId) deny("/app/settings/connected-accounts", "wa_phone_required");

  const { data: account } = await supabase
    .from("wa_accounts")
    .select(
      "id, organization_id, waba_id, phone_number_id, status, scopes, token_ciphertext, token_iv, token_tag, token_expires_at",
    )
    .eq("organization_id", workspace.active.organizationId)
    .eq("phone_number_id", phoneNumberId)
    .maybeSingle();

  if (!account) {
    redirect("/app/settings/connected-accounts?disconnected=1");
  }

  const result = disconnectWhatsAppAccount({
    account: {
      organizationId: account.organization_id,
      wabaId: account.waba_id,
      phoneNumberId: account.phone_number_id,
      status: account.status,
      scopes: account.scopes ?? [],
      encrypted: account.token_ciphertext
        ? {
            ciphertext: account.token_ciphertext,
            iv: account.token_iv ?? "",
            tag: account.token_tag ?? "",
          }
        : null,
      expiresAt: account.token_expires_at ? new Date(account.token_expires_at).getTime() : null,
    },
  });

  const { error } = await supabase
    .from("wa_accounts")
    .update({
      status: result.account.status,
      token_ciphertext: null,
      token_iv: null,
      token_tag: null,
      token_expires_at: null,
      scopes: [],
      disconnected_at: new Date().toISOString(),
    })
    .eq("id", account.id)
    .eq("organization_id", workspace.active.organizationId);
  if (error) deny("/app/settings/connected-accounts", "disconnect_failed");

  revalidatePath("/app/settings/connected-accounts");
  revalidatePath("/app/automation");
  redirect("/app/settings/connected-accounts?disconnected=1");
}
