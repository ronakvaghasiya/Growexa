import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Button, Input } from "@growexa/ui";
import { BUILTIN_AGENTS, getBuiltinAgent, isOpenAiConfigured, type AgentKey } from "@growexa/ai";
import { ErrorBanner, PageHeader } from "@/components/crm/page-header";
import { GatedPanel } from "@/components/gated-panel";
import { runAgentAction, upsertAgentConfigAction } from "@/lib/agents/actions";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { createDashboardSupabase, dashboardSupabaseReady } from "@/lib/supabase";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Agent config" };

const KEYS = new Set(["sales", "support", "onboarding"]);

export default async function AgentDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ key: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { key } = await params;
  if (!KEYS.has(key)) notFound();
  const agentKey = key as AgentKey;
  const builtin = getBuiltinAgent(agentKey);
  const workspace = await requireDashboardWorkspace(`/app/agents/${agentKey}`);
  const q = await searchParams;
  const error = typeof q.error === "string" ? q.error : null;
  const saved = q.saved === "1";
  const runId = typeof q.run === "string" ? q.run : null;

  if (!isFeatureEnabled("aiAgentsLive")) {
    return (
      <div className="space-y-6">
        <PageHeader title={builtin.name} description={builtin.description} />
        <GatedPanel title="AI Agents unavailable" description="Feature flag off." badge="Unavailable" />
      </div>
    );
  }

  let cfg: {
    active: boolean;
    paused: boolean;
    model: string;
    instructions: string;
    knowledge: string;
    enabled_tools: string[];
    monthly_token_budget: number;
    tokens_used_month: number;
  } | null = null;

  let lastReply: string | null = null;
  if (dashboardSupabaseReady()) {
    const supabase = await createDashboardSupabase();
    const { data } = await supabase
      .from("ai_agent_org_configs")
      .select(
        "active, paused, model, instructions, knowledge, enabled_tools, monthly_token_budget, tokens_used_month",
      )
      .eq("organization_id", workspace.active.organizationId)
      .eq("agent_key", agentKey)
      .maybeSingle();
    if (data) {
      const row = data as {
        active: boolean;
        paused: boolean;
        model: string;
        instructions: string;
        knowledge: string;
        enabled_tools: unknown;
        monthly_token_budget: number;
        tokens_used_month: number;
      };
      cfg = {
        ...row,
        enabled_tools: Array.isArray(row.enabled_tools) ? (row.enabled_tools as string[]) : [],
      };
    }
    if (runId) {
      const { data: run } = await supabase
        .from("ai_agent_runs")
        .select("output_summary, status")
        .eq("id", runId)
        .eq("organization_id", workspace.active.organizationId)
        .maybeSingle();
      lastReply = (run as { output_summary?: string } | null)?.output_summary ?? null;
    }
  }

  const openaiReady = isOpenAiConfigured();

  return (
    <div className="space-y-8">
      <PageHeader
        title={builtin.name}
        description={builtin.description}
        actions={
          <Link href="/app/agents" className="text-sm text-teal underline-offset-2 hover:underline">
            All agents
          </Link>
        }
      />
      {error ? <ErrorBanner code={error} /> : null}
      {saved ? (
        <p className="text-sm text-success">Configuration saved.</p>
      ) : null}
      {!openaiReady ? (
        <Badge variant="warning">OPENAI_API_KEY not configured — runs gated</Badge>
      ) : (
        <Badge variant="success">OpenAI configured</Badge>
      )}

      <form action={upsertAgentConfigAction} className="space-y-4 rounded-lg border border-edge p-4">
        <input type="hidden" name="agentKey" value={agentKey} />
        <fieldset className="flex flex-wrap gap-4 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" name="active" value="1" defaultChecked={cfg?.active ?? false} />
            Active
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" name="paused" value="1" defaultChecked={cfg?.paused ?? false} />
            Paused
          </label>
        </fieldset>
        <label className="block space-y-1 text-sm">
          <span className="text-ink-muted">Model</span>
          <Input name="model" defaultValue={cfg?.model ?? builtin.defaultModel} maxLength={80} />
        </label>
        <label className="block space-y-1 text-sm">
          <span className="text-ink-muted">Monthly token budget</span>
          <Input
            name="monthlyTokenBudget"
            type="number"
            min={0}
            max={10000000}
            defaultValue={cfg?.monthly_token_budget ?? builtin.defaultMonthlyTokenBudget}
          />
        </label>
        <label className="block space-y-1 text-sm">
          <span className="text-ink-muted">Instructions</span>
          <textarea
            name="instructions"
            rows={6}
            className="w-full rounded-md border border-border bg-bg-elevated px-3 py-2 text-sm"
            defaultValue={cfg?.instructions || builtin.defaultInstructions}
            maxLength={16000}
          />
        </label>
        <label className="block space-y-1 text-sm">
          <span className="text-ink-muted">Knowledge</span>
          <textarea
            name="knowledge"
            rows={5}
            className="w-full rounded-md border border-border bg-bg-elevated px-3 py-2 text-sm"
            defaultValue={cfg?.knowledge || builtin.defaultKnowledge}
            maxLength={24000}
          />
        </label>
        <fieldset className="space-y-2">
          <legend className="text-sm text-ink-muted">Enabled tools</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {builtin.tools.map((tool) => {
              const checked = (cfg?.enabled_tools?.length
                ? cfg.enabled_tools
                : builtin.tools.map((t) => t.name)
              ).includes(tool.name);
              return (
                <label key={tool.name} className="flex items-start gap-2 text-sm">
                  <input
                    type="checkbox"
                    name="enabledTool"
                    value={tool.name}
                    defaultChecked={checked}
                    className="mt-1"
                  />
                  <span>
                    <span className="font-medium">{tool.name}</span>
                    {tool.sensitivity === "sensitive" ? (
                      <span className="text-ink-muted"> · needs approval</span>
                    ) : null}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
        <p className="text-xs text-ink-muted">
          Used this month: {(cfg?.tokens_used_month ?? 0).toLocaleString()} tokens. Unknown tool
          names are rejected at save and at execution.
        </p>
        <Button type="submit">Save configuration</Button>
      </form>

      <form action={runAgentAction} className="space-y-3 rounded-lg border border-edge p-4">
        <input type="hidden" name="agentKey" value={agentKey} />
        <h2 className="font-display text-lg font-semibold">Test run</h2>
        <p className="text-sm text-ink-muted">
          Requires Active + OPENAI_API_KEY. Sensitive tools queue for approval — never fake live sends.
        </p>
        <textarea
          name="message"
          rows={3}
          required
          maxLength={8000}
          placeholder="Ask the agent…"
          className="w-full rounded-md border border-border bg-bg-elevated px-3 py-2 text-sm"
        />
        <Button type="submit" disabled={!openaiReady}>
          Run agent
        </Button>
        {lastReply ? (
          <div className="rounded-md bg-bg-muted/50 p-3 text-sm whitespace-pre-wrap">{lastReply}</div>
        ) : null}
      </form>

      <p className="text-xs text-ink-muted">
        Built-in catalog: {BUILTIN_AGENTS.map((a) => a.key).join(", ")}. Platform controls live in Super Admin.
      </p>
    </div>
  );
}
