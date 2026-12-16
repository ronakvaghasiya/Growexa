import type { Metadata } from "next";
import Link from "next/link";
import { Badge, EmptyState } from "@growexa/ui";
import { PageHeader } from "@/components/crm/page-header";
import { GatedPanel } from "@/components/gated-panel";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { createDashboardSupabase, dashboardSupabaseReady } from "@/lib/supabase";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Agent history" };

type Run = {
  id: string;
  agent_key: string;
  status: string;
  input_summary: string | null;
  output_summary: string | null;
  input_tokens: number;
  output_tokens: number;
  model: string | null;
  created_at: string;
};

export default async function AgentHistoryPage() {
  const workspace = await requireDashboardWorkspace("/app/agents/history");

  if (!isFeatureEnabled("aiAgentsLive")) {
    return (
      <div className="space-y-6">
        <PageHeader title="Agent history" description="Run log and token usage." />
        <GatedPanel title="Unavailable" description="aiAgentsLive is off." badge="Unavailable" />
      </div>
    );
  }

  let runs: Run[] = [];
  if (dashboardSupabaseReady()) {
    const supabase = await createDashboardSupabase();
    const { data } = await supabase
      .from("ai_agent_runs")
      .select(
        "id, agent_key, status, input_summary, output_summary, input_tokens, output_tokens, model, created_at",
      )
      .eq("organization_id", workspace.active.organizationId)
      .order("created_at", { ascending: false })
      .limit(50);
    runs = (data ?? []) as Run[];
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Agent history"
        description="Persisted runs with token counts. Empty means no runs yet — not fabricated history."
        actions={
          <Link href="/app/agents" className="text-sm text-teal underline-offset-2 hover:underline">
            Agents
          </Link>
        }
      />
      {runs.length === 0 ? (
        <EmptyState title="No runs yet" description="Activate an agent and run a test." />
      ) : (
        <ul className="divide-y divide-edge rounded-lg border border-edge">
          {runs.map((run) => (
            <li key={run.id} className="space-y-1 px-4 py-3 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium capitalize">{run.agent_key}</span>
                <Badge variant="muted">{run.status}</Badge>
                <span className="text-xs text-ink-muted">
                  {run.model} · in {run.input_tokens} / out {run.output_tokens}
                </span>
              </div>
              <p className="text-ink-muted">{run.input_summary}</p>
              {run.output_summary ? (
                <p className="text-ink whitespace-pre-wrap">{run.output_summary.slice(0, 400)}</p>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
