import { createDashboardSupabase } from "@/lib/supabase";
import { aggregateWhatsAppAnalytics, type WaAnalyticsEvent } from "./analytics";
import { evaluateWhatsAppGates } from "./gates";
import { accountPublicView } from "./tokens";

export async function loadWaConnectionSummary(organizationId: string) {
  const gates = evaluateWhatsAppGates();
  const supabase = await createDashboardSupabase();
  const { data: accounts } = await supabase
    .from("wa_accounts")
    .select(
      "phone_number_id, waba_id, display_phone, display_name, status, scopes, token_expires_at",
    )
    .eq("organization_id", organizationId)
    .order("updated_at", { ascending: false })
    .limit(10);

  const publicAccounts = (accounts ?? []).map((a) =>
    accountPublicView({
      phoneNumberId: a.phone_number_id,
      wabaId: a.waba_id,
      displayPhone: a.display_phone,
      displayName: a.display_name,
      status: a.status,
      scopes: a.scopes ?? [],
      expiresAt: a.token_expires_at ? new Date(a.token_expires_at).getTime() : null,
    }),
  );

  return { gates, accounts: publicAccounts };
}

export async function loadWaAutomationWorkspace(organizationId: string) {
  const supabase = await createDashboardSupabase();
  const [
    { data: templates },
    { data: conversations },
    { data: events },
    { data: docs },
    connection,
  ] = await Promise.all([
    supabase
      .from("wa_templates")
      .select("id, name, language, category, body, variables, provider_status, enabled, updated_at")
      .eq("organization_id", organizationId)
      .order("updated_at", { ascending: false })
      .limit(50),
    supabase
      .from("wa_conversations")
      .select("id, wa_user_id, status, handover_state, last_message_at, updated_at")
      .eq("organization_id", organizationId)
      .order("updated_at", { ascending: false })
      .limit(50),
    supabase
      .from("wa_automation_events")
      .select("wa_account_id, conversation_id, outcome, message_type, created_at")
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false })
      .limit(500),
    supabase
      .from("wa_knowledge_docs")
      .select("id, title, mime_type, byte_size, created_at, deleted_at")
      .eq("organization_id", organizationId)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(50),
    loadWaConnectionSummary(organizationId),
  ]);

  const analyticsEvents: WaAnalyticsEvent[] = (events ?? []).map((e) => ({
    organizationId,
    waAccountId: e.wa_account_id,
    conversationId: e.conversation_id,
    outcome: e.outcome,
    messageType: e.message_type,
    createdAt: new Date(e.created_at).getTime(),
  }));

  return {
    ...connection,
    templates: templates ?? [],
    conversations: conversations ?? [],
    knowledgeDocs: docs ?? [],
    analytics: aggregateWhatsAppAnalytics(organizationId, analyticsEvents),
  };
}
