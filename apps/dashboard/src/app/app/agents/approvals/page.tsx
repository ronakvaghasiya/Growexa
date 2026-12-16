import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Button, EmptyState } from "@growexa/ui";
import { ErrorBanner, PageHeader } from "@/components/crm/page-header";
import { GatedPanel } from "@/components/gated-panel";
import { reviewToolApprovalAction } from "@/lib/agents/actions";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { createDashboardSupabase, dashboardSupabaseReady } from "@/lib/supabase";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Agent approvals" };

type Approval = {
  id: string;
  tool_name: string;
  arguments: Record<string, unknown>;
  status: string;
  created_at: string;
};

export default async function AgentApprovalsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const workspace = await requireDashboardWorkspace("/app/agents/approvals");
  const params = await searchParams;
  const error = typeof params.error === "string" ? params.error : null;

  if (!isFeatureEnabled("aiAgentsLive")) {
    return (
      <div className="space-y-6">
        <PageHeader title="Tool approvals" description="Human review for sensitive agent tools." />
        <GatedPanel title="Unavailable" description="aiAgentsLive is off." badge="Unavailable" />
      </div>
    );
  }

  let rows: Approval[] = [];
  if (dashboardSupabaseReady()) {
    const supabase = await createDashboardSupabase();
    const { data } = await supabase
      .from("ai_agent_tool_approvals")
      .select("id, tool_name, arguments, status, created_at")
      .eq("organization_id", workspace.active.organizationId)
      .eq("status", "pending")
      .order("created_at", { ascending: false })
      .limit(50);
    rows = (data ?? []) as Approval[];
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tool approvals"
        description="Sensitive tools (status updates, simulated sends) require human approval. Approval does not enable live Meta/WhatsApp."
        actions={
          <Link href="/app/agents" className="text-sm text-teal underline-offset-2 hover:underline">
            Agents
          </Link>
        }
      />
      {error ? <ErrorBanner code={error} /> : null}
      {params.reviewed === "1" ? (
        <p className="text-sm text-success">
          Review recorded
          {params.executed === "1"
            ? " — local/simulated side effects applied (no Meta/WhatsApp live send)."
            : "."}
        </p>
      ) : null}
      {rows.length === 0 ? (
        <EmptyState
          title="No pending approvals"
          description="Sensitive tool calls will appear here."
          action={<Badge variant="muted">Empty</Badge>}
        />
      ) : (
        <ul className="space-y-4">
          {rows.map((row) => (
            <li key={row.id} className="rounded-lg border border-edge p-4 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-medium">{row.tool_name}</p>
                <Badge variant="warning">{row.status}</Badge>
                <span className="text-xs text-ink-muted">{new Date(row.created_at).toISOString()}</span>
              </div>
              <pre className="overflow-x-auto rounded bg-bg-muted/60 p-2 text-xs">
                {JSON.stringify(row.arguments ?? {}, null, 2)}
              </pre>
              <div className="flex flex-wrap gap-2">
                <form action={reviewToolApprovalAction}>
                  <input type="hidden" name="approvalId" value={row.id} />
                  <input type="hidden" name="decision" value="approved" />
                  <Button type="submit" size="sm">
                    Approve
                  </Button>
                </form>
                <form action={reviewToolApprovalAction}>
                  <input type="hidden" name="approvalId" value={row.id} />
                  <input type="hidden" name="decision" value="rejected" />
                  <Button type="submit" size="sm" variant="secondary">
                    Reject
                  </Button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
