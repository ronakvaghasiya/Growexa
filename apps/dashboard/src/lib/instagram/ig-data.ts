import { createDashboardSupabase } from "@/lib/supabase";
import { aggregateAutomationAnalytics, type AnalyticsEvent } from "./analytics";
import { accountPublicView } from "./tokens";
import { evaluateMetaGates } from "./gates";

export async function loadIgConnectionSummary(organizationId: string) {
  const gates = evaluateMetaGates();
  const supabase = await createDashboardSupabase();
  const { data: accounts } = await supabase
    .from("ig_accounts")
    .select("ig_user_id, username, status, scopes, token_expires_at")
    .eq("organization_id", organizationId)
    .order("updated_at", { ascending: false })
    .limit(10);

  const publicAccounts = (accounts ?? []).map((a) =>
    accountPublicView({
      igUserId: a.ig_user_id,
      username: a.username,
      status: a.status,
      scopes: a.scopes ?? [],
      expiresAt: a.token_expires_at ? new Date(a.token_expires_at).getTime() : null,
    }),
  );

  return { gates, accounts: publicAccounts };
}

export async function loadIgAutomationWorkspace(organizationId: string) {
  const supabase = await createDashboardSupabase();
  const [{ data: templates }, { data: rules }, { data: events }, connection] = await Promise.all([
    supabase
      .from("ig_reply_templates")
      .select("id, name, body, variables, enabled, updated_at")
      .eq("organization_id", organizationId)
      .order("updated_at", { ascending: false })
      .limit(50),
    supabase
      .from("ig_automation_rules")
      .select(
        "id, name, trigger_type, keywords, template_id, reply_body, priority, enabled, ig_account_id",
      )
      .eq("organization_id", organizationId)
      .order("priority", { ascending: true })
      .limit(100),
    supabase
      .from("ig_automation_events")
      .select("ig_account_id, rule_id, outcome, message_type, created_at")
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false })
      .limit(500),
    loadIgConnectionSummary(organizationId),
  ]);

  const analyticsEvents: AnalyticsEvent[] = (events ?? []).map((e) => ({
    organizationId,
    igAccountId: e.ig_account_id,
    ruleId: e.rule_id,
    outcome: e.outcome,
    messageType: e.message_type,
    createdAt: new Date(e.created_at).getTime(),
  }));

  return {
    ...connection,
    templates: templates ?? [],
    rules: rules ?? [],
    analytics: aggregateAutomationAnalytics(organizationId, analyticsEvents),
  };
}
