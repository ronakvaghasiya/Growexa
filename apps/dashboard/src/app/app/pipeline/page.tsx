import type { Metadata } from "next";
import Link from "next/link";
import { Button, EmptyState } from "@growexa/ui";
import { LeadStatusChip } from "@/components/crm/lead-status-chip";
import { ErrorBanner, PageHeader } from "@/components/crm/page-header";
import { PIPELINE_STATUSES } from "@/lib/crm/lead-status";
import { updateLeadStatusAction } from "@/lib/crm/leads-actions";
import { listPipelineLeads } from "@/lib/crm/leads-data";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Pipeline" };

export default async function PipelinePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const workspace = await requireDashboardWorkspace("/app/pipeline");
  const params = await searchParams;
  const error = typeof params.error === "string" ? params.error : null;
  const { byStatus, available } = await listPipelineLeads(workspace.active.organizationId);
  const total = PIPELINE_STATUSES.reduce((n, s) => n + byStatus[s].length, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pipeline"
        description="Stage board with keyboard-accessible moves. Drag-and-drop can land later without changing contracts."
        actions={
          <Link href="/app/leads/new">
            <Button size="sm">New lead</Button>
          </Link>
        }
      />
      <ErrorBanner code={error} />

      {!available ? (
        <EmptyState
          title="Pipeline unavailable"
          description="Database unconfigured or query failed — no fabricated board."
        />
      ) : total === 0 ? (
        <EmptyState
          title="No open leads"
          description="Create a lead to populate the pipeline."
          action={
            <Link href="/app/leads/new">
              <Button size="sm">New lead</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid gap-3 lg:grid-cols-5">
          {PIPELINE_STATUSES.map((status) => (
            <section
              key={status}
              className="min-w-0 rounded-md border border-border bg-bg-elevated/70 p-3"
              aria-label={`${status} column`}
            >
              <div className="mb-3 flex items-center justify-between gap-2 border-b border-border pb-2">
                <LeadStatusChip status={status} />
                <span className="font-mono text-xs text-ink-muted">{byStatus[status].length}</span>
              </div>
              <ul className="space-y-2">
                {byStatus[status].length === 0 ? (
                  <li className="py-6 text-center text-xs text-ink-muted">Empty</li>
                ) : (
                  byStatus[status].map((lead) => (
                    <li
                      key={lead.id}
                      className="rounded-md border border-border/80 bg-bg px-2.5 py-2 transition-colors hover:border-border"
                    >
                      <Link
                        href={`/app/leads/${lead.id}`}
                        className="block text-sm font-medium underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus"
                      >
                        {lead.full_name || lead.email || "Untitled"}
                      </Link>
                      <p className="mt-0.5 truncate text-xs text-ink-muted">
                        {lead.next_action || lead.source || "—"}
                      </p>
                      <form action={updateLeadStatusAction} className="mt-2 flex items-center gap-1.5">
                        <input type="hidden" name="lead_id" value={lead.id} />
                        <input type="hidden" name="return_to" value="/app/pipeline" />
                        <label className="sr-only" htmlFor={`status-${lead.id}`}>
                          Move stage
                        </label>
                        <select
                          id={`status-${lead.id}`}
                          name="status"
                          defaultValue={lead.status}
                          className="h-8 flex-1 rounded-md border border-border bg-bg-elevated px-2 text-xs text-ink focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus"
                        >
                          {PIPELINE_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                        <Button type="submit" size="sm" variant="outline">
                          Move
                        </Button>
                      </form>
                    </li>
                  ))
                )}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
