import { Badge, Button, Input } from "@growexa/ui";
import { BUILTIN_AGENTS, isOpenAiConfigured } from "@growexa/ai";
import { InlineNotice, GatedPanel, PageHeader } from "@/components/gated-panel";
import { updatePlatformAgentControlAction } from "@/lib/ai-agent-actions";
import { ADMIN_FEATURE_FLAGS } from "@/lib/feature-flags";
import { requireAdminSession } from "@/lib/session";
import { adminSupabaseReady, createAdminSupabase } from "@/lib/supabase";

type PlatformControl = {
  agent_key: string;
  globally_enabled: boolean;
  forced_model: string | null;
  max_monthly_token_budget: number | null;
  notes: string;
};

type UsageRow = {
  agent_key: string;
  tokens_used_month: number;
  estimated_cost_micros: number;
};

export default async function AiAgentsAdminPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminSession("admin:settings:write");
  const params = await searchParams;
  const error = typeof params.error === "string" ? params.error : undefined;
  const saved = params.saved === "1";

  if (!ADMIN_FEATURE_FLAGS.aiAgentsControlLive) {
    return (
      <div className="space-y-6">
        <PageHeader title="AI Agent Control Centre" description="Platform controls for tenant agents." />
        <GatedPanel
          title="Unavailable"
          description="aiAgentsControlLive is off."
          badge="Unavailable"
        />
      </div>
    );
  }

  if (!adminSupabaseReady()) {
    return (
      <div className="space-y-6">
        <PageHeader title="AI Agent Control Centre" description="Platform controls for tenant agents." />
        <p className="text-sm text-ink-muted">Database unconfigured.</p>
      </div>
    );
  }

  const supabase = await createAdminSupabase();
  const [{ data: controls }, { data: usage }, { data: audit }, { count: pendingApprovals }] =
    await Promise.all([
      supabase.from("ai_agent_platform_controls").select("*"),
      supabase
        .from("ai_agent_org_configs")
        .select("agent_key, tokens_used_month, estimated_cost_micros"),
      supabase
        .from("ai_agent_audit_events")
        .select("id, agent_key, action, created_at, detail")
        .order("created_at", { ascending: false })
        .limit(30),
      supabase
        .from("ai_agent_tool_approvals")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending"),
    ]);

  const controlByKey = new Map(
    ((controls ?? []) as PlatformControl[]).map((c) => [c.agent_key, c]),
  );

  const usageByKey = new Map<string, { tokens: number; cost: number; orgs: number }>();
  for (const row of (usage ?? []) as UsageRow[]) {
    const cur = usageByKey.get(row.agent_key) ?? { tokens: 0, cost: 0, orgs: 0 };
    cur.tokens += row.tokens_used_month ?? 0;
    cur.cost += row.estimated_cost_micros ?? 0;
    cur.orgs += 1;
    usageByKey.set(row.agent_key, cur);
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="AI Agent Control Centre"
        description="Activate/deactivate agents platform-wide, force models, budgets, audit. Tenant configs stay in dashboard. No secrets in UI."
      />
      <InlineNotice
        badge={isOpenAiConfigured() ? "OpenAI ready" : "OpenAI absent"}
        title={isOpenAiConfigured() ? "Provider key present on this process" : "OPENAI_API_KEY not configured"}
        description="Runs remain gated without a key. Never invent completions or live Meta sends."
      />
      {saved ? (
        <InlineNotice badge="Saved" title="Platform control updated" description="Audit event appended." />
      ) : null}
      {error ? (
        <InlineNotice badge="Error" title="Update failed" description={error} />
      ) : null}
      <p className="text-sm text-ink-muted">
        Pending sensitive tool approvals across tenants: {pendingApprovals ?? 0}
      </p>

      <div className="space-y-6">
        {BUILTIN_AGENTS.map((agent) => {
          const ctrl = controlByKey.get(agent.key);
          const u = usageByKey.get(agent.key);
          return (
            <form
              key={agent.key}
              action={updatePlatformAgentControlAction}
              className="space-y-3 rounded-lg border border-edge p-4"
            >
              <input type="hidden" name="agentKey" value={agent.key} />
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-lg font-semibold">{agent.name}</h2>
                <Badge variant={ctrl?.globally_enabled === false ? "warning" : "success"}>
                  {ctrl?.globally_enabled === false ? "Globally off" : "Globally on"}
                </Badge>
              </div>
              <p className="text-sm text-ink-muted">{agent.description}</p>
              <p className="text-xs text-ink-muted">
                Tenant usage (sum): {(u?.tokens ?? 0).toLocaleString()} tokens across {u?.orgs ?? 0}{" "}
                orgs · est. micros {u?.cost ?? 0} (not a Razorpay charge)
              </p>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  name="globallyEnabled"
                  value="1"
                  defaultChecked={ctrl?.globally_enabled ?? true}
                />
                Globally enabled
              </label>
              <label className="block space-y-1 text-sm">
                <span className="text-ink-muted">Forced model (optional)</span>
                <Input name="forcedModel" defaultValue={ctrl?.forced_model ?? ""} placeholder="gpt-4o-mini" />
              </label>
              <label className="block space-y-1 text-sm">
                <span className="text-ink-muted">Max monthly token budget (optional cap)</span>
                <Input
                  name="maxMonthlyTokenBudget"
                  type="number"
                  min={0}
                  defaultValue={ctrl?.max_monthly_token_budget ?? ""}
                />
              </label>
              <label className="block space-y-1 text-sm">
                <span className="text-ink-muted">Notes</span>
                <textarea
                  name="notes"
                  rows={2}
                  className="w-full rounded-md border border-border bg-bg-elevated px-3 py-2 text-sm"
                  defaultValue={ctrl?.notes ?? ""}
                />
              </label>
              <Button type="submit" size="sm">
                Save control
              </Button>
            </form>
          );
        })}
      </div>

      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold">Recent audit</h2>
        {(audit ?? []).length === 0 ? (
          <p className="text-sm text-ink-muted">No audit events yet.</p>
        ) : (
          <ul className="divide-y divide-edge rounded-lg border border-edge text-sm">
            {(audit as { id: string; agent_key: string | null; action: string; created_at: string }[]).map(
              (ev) => (
                <li key={ev.id} className="flex flex-wrap gap-2 px-3 py-2">
                  <span className="font-medium">{ev.action}</span>
                  <span className="text-ink-muted">{ev.agent_key ?? "—"}</span>
                  <span className="text-xs text-ink-muted">{ev.created_at}</span>
                </li>
              ),
            )}
          </ul>
        )}
      </section>
    </div>
  );
}
