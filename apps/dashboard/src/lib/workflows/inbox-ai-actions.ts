"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { can } from "@growexa/auth";
import { isOpenAiConfigured, structuredChat } from "@growexa/ai";
import { isFeatureEnabled } from "../feature-flags";
import { buildPrincipal } from "../nav";
import { createDashboardSupabase, dashboardSupabaseReady } from "../supabase";
import { requireDashboardWorkspace } from "../workspace";

function deny(code: string): never {
  redirect(`/app/automation/inbox?error=${code}`);
}

/**
 * Draft an AI reply for a simulated conversation. Never sends live Meta/WA.
 * Persists as outbound [SIMULATED][AI DRAFT] when accepted.
 */
export async function draftSimInboxAiReplyAction(formData: FormData) {
  if (!isFeatureEnabled("simulatedUnifiedInboxLive")) deny("inbox_gated");
  if (!isFeatureEnabled("aiAgentsLive")) deny("agents_gated");

  const workspace = await requireDashboardWorkspace("/app/automation/inbox");
  const principal = buildPrincipal({
    orgRole: workspace.active.role,
    selfServeRole: workspace.active.organization.orgType,
    emailVerified: workspace.emailVerified,
  });
  if (!can(principal, "org:manage")) deny("forbidden");
  if (!dashboardSupabaseReady()) deny("supabase_unconfigured");
  if (!isOpenAiConfigured()) deny("missing_key");

  const conversationId = String(formData.get("conversationId") ?? "").trim();
  if (!conversationId) deny("invalid_conversation");

  const supabase = await createDashboardSupabase();
  const orgId = workspace.active.organizationId;

  const { data: conv } = await supabase
    .from("sim_conversations")
    .select("id, channel, external_user, handover_state")
    .eq("id", conversationId)
    .eq("organization_id", orgId)
    .maybeSingle();
  if (!conv) deny("conversation_not_found");

  const { data: msgs } = await supabase
    .from("sim_messages")
    .select("direction, body")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: false })
    .limit(8);

  const transcript = ((msgs ?? []) as { direction: string; body: string }[])
    .reverse()
    .map((m) => `${m.direction}: ${m.body}`)
    .join("\n")
    .slice(0, 6000);

  const result = await structuredChat(
    {
      system:
        'You draft short support replies for a simulated inbox. Return JSON {"reply":"..."}. Never claim live delivery. Never invent customer facts.',
      user: `Channel: ${(conv as { channel: string }).channel}\nUser: ${(conv as { external_user: string }).external_user}\nTranscript:\n${transcript}`,
      maxOutputTokens: 400,
      temperature: 0.4,
    },
    (raw) => {
      if (raw && typeof raw === "object" && typeof (raw as { reply?: unknown }).reply === "string") {
        return { reply: (raw as { reply: string }).reply.slice(0, 2000) };
      }
      return null;
    },
  );

  if (!result.ok) deny(result.errorCode);

  const { error: msgError } = await supabase.from("sim_messages").insert({
    conversation_id: conversationId,
    organization_id: orgId,
    direction: "outbound",
    body: `[SIMULATED][AI DRAFT] ${result.data.reply}`,
    simulated: true,
  });
  if (msgError) deny("persist_failed");
  const { error: convError } = await supabase
    .from("sim_conversations")
    .update({ last_message_at: new Date().toISOString() })
    .eq("id", conversationId)
    .eq("organization_id", orgId);
  if (convError) deny("persist_failed");

  revalidatePath("/app/automation/inbox");
  redirect("/app/automation/inbox?ai_draft=1");
}

export async function addSimConversationNoteAction(formData: FormData) {
  if (!isFeatureEnabled("simulatedUnifiedInboxLive")) deny("inbox_gated");
  const workspace = await requireDashboardWorkspace("/app/automation/inbox");
  if (!dashboardSupabaseReady()) deny("supabase_unconfigured");

  const conversationId = String(formData.get("conversationId") ?? "").trim();
  const body = String(formData.get("note") ?? "").trim().slice(0, 4000);
  if (!conversationId || !body) deny("invalid_note");

  const supabase = await createDashboardSupabase();
  const orgId = workspace.active.organizationId;

  const { error: noteError } = await supabase.from("sim_conversation_notes").insert({
    conversation_id: conversationId,
    organization_id: orgId,
    author_user_id: workspace.userId,
    body,
  });
  if (noteError) deny("persist_failed");
  const { error: noteConvError } = await supabase
    .from("sim_conversations")
    .update({ notes: body.slice(0, 500) })
    .eq("id", conversationId)
    .eq("organization_id", orgId);
  if (noteConvError) deny("persist_failed");

  revalidatePath("/app/automation/inbox");
  redirect("/app/automation/inbox?noted=1");
}
