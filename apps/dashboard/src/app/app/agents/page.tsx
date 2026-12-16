import type { Metadata } from "next";
import Link from "next/link";
import { Badge, EmptyState } from "@growexa/ui";
import { BUILTIN_AGENTS, isOpenAiConfigured } from "@growexa/ai";
import { ErrorBanner, PageHeader } from "@/components/crm/page-header";
import { GatedPanel } from "@/components/gated-panel";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { createDashboardSupabase, dashboardSupabaseReady } from "@/lib/supabase";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "AI Agents" };

type OrgConfigRow = {
  agent_key: string;
  active: boolean;
  paused: boolean;
  model: string;
  tokens_used_month: number;
  monthly_token_budget: number;
  estimated_cost_micros: number;
};

export default async function AgentsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const workspace = await requireDashboardWorkspace("/app/agents");
  const params = await searchParams;
  const error = typeof params.error === "string" ? params.error : null;

  if (!isFeatureEnabled("aiAgentsLive")) {
    return (
      <div className="space-y-6">
        <PageHeader title="AI Agents" description="Sales, Support, and Onboarding copilots." />
        <GatedPanel
          title="AI Agents unavailable"
          description="Enable aiAgentsLive to manage tenant agents."
          badge="Unavailable"
        />
      </div>
    );
  }

  const openaiReady = isOpenAiConfigured();
  let configs: OrgConfigRow[] = [];
  if (dashboardSupabaseReady()) {
    const supabase = await createDashboardSupabase();
    const { data } = await supabase
      .from("ai_agent_org_configs")
      .select(
        "agent_key, active, paused, model, tokens_used_month, monthly_token_budget, estimated_cost_micros",
      )
      .eq("organization_id", workspace.active.organizationId);
    configs = (data ?? []) as OrgConfigRow[];
  }

  const byKey = new Map(configs.map((c) => [c.agent_key, c]));

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Agents"
        description="Tenant-scoped Sales, Support, and Onboarding agents. Server-side OpenAI only — sensitive tools need human approval."
      />
      {error ? <ErrorBanner code={error} /> : null}
      {!openaiReady ? (
        <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-ink">
          <p className="font-medium">OpenAI not configured</p>
          <p className="mt-1 text-ink-muted">
            Set <code className="text-xs">OPENAI_API_KEY</code> on the dashboard server to run agents.
            Config and history still work; runs stay gated — no invented replies.
          </p>
        </div>
      ) : null}
      {!dashboardSupabaseReady() ? (
        <EmptyState
          title="Database unconfigured"
          description="Connect Supabase to persist agent configs and run history."
        />
      ) : (
        <ul className="divide-y divide-edge rounded-lg border border-edge">
          {BUILTIN_AGENTS.map((agent) => {
            const cfg = byKey.get(agent.key);
            const active = cfg?.active ?? false;
            const paused = cfg?.paused ?? false;
            return (
              <li key={agent.key} className="flex flex-wrap items-center justify-between gap-3 px-4 py-4">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium text-ink">{agent.name}</p>
                    <Badge variant={active ? (paused ? "warning" : "success") : "muted"}>
                      {!active ? "Inactive" : paused ? "Paused" : "Active"}
                    </Badge>
                  </div>
                  <p className="text-sm text-ink-muted">{agent.description}</p>
                  {cfg ? (
                    <p className="text-xs text-ink-muted">
                      Model {cfg.model} · Tokens {cfg.tokens_used_month.toLocaleString()} /{" "}
                      {cfg.monthly_token_budget.toLocaleString()} · Est. cost ₹
                      {((cfg.estimated_cost_micros / 1_000_000) * 85).toFixed(2)} (FX estimate, not billing)
                    </p>
                  ) : (
                    <p className="text-xs text-ink-muted">Not provisioned yet — open to configure.</p>
                  )}
                </div>
                <Link
                  href={`/app/agents/${agent.key}`}
                  className="inline-flex h-8 items-center rounded-md bg-bg-muted px-3 text-sm font-medium text-ink hover:bg-border"
                >
                  Configure
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      <div className="flex flex-wrap gap-3 text-sm">
        <Link className="text-teal underline-offset-2 hover:underline" href="/app/agents/approvals">
          Pending tool approvals
        </Link>
        <Link className="text-teal underline-offset-2 hover:underline" href="/app/agents/history">
          Run history
        </Link>
      </div>
    </div>
  );
}
