import { Input } from "@growexa/ui";
import { DataTable, Pagination } from "@/components/data-table";
import { FilterBar } from "@/components/filter-bar";
import { InlineNotice, GatedPanel, PageHeader } from "@/components/gated-panel";
import { StatusChip } from "@/components/status-chip";
import { listAutomationDispatches, pageSize } from "@/lib/admin-data";
import { formatIso, shortId } from "@/lib/admin-format";
import { ADMIN_FEATURE_FLAGS } from "@/lib/feature-flags";
import { requireAdminSession } from "@/lib/session";
import { adminSupabaseReady } from "@/lib/supabase";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminSession("admin:automation:read");
  const params = await searchParams;
  const page = Number(typeof params.page === "string" ? params.page : "1") || 1;
  const status = typeof params.status === "string" ? params.status : undefined;
  const workflowKey =
    typeof params.workflow_key === "string" ? params.workflow_key : undefined;

  if (!ADMIN_FEATURE_FLAGS.automationLogsLive) {
    return (
      <div className="space-y-6">
        <PageHeader title="Automation logs" description="Outbound automation dispatch receipts." />
        <GatedPanel
          title="Automation logs unavailable"
          description="Dispatch schema or ops flag is off. No invented runs."
          badge="Unavailable"
        />
      </div>
    );
  }

  if (!adminSupabaseReady()) {
    return (
      <div className="space-y-6">
        <PageHeader title="Automation logs" description="Outbound automation dispatch receipts." />
        <p className="text-sm text-ink-muted">Database unconfigured — cannot load dispatches.</p>
      </div>
    );
  }

  const { rows, total } = await listAutomationDispatches({
    page,
    status,
    workflowKey,
  });
  const workflowsLive = ADMIN_FEATURE_FLAGS.automationWorkflowsLive;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Automation logs"
        description="Outbound automation_dispatches receipts only. Empty = 0 runs. Retries and licensed n8n ops stay gated (B-N8N-1)."
      />
      <InlineNotice
        badge={workflowsLive ? "Workflows live" : "Logs only"}
        title={workflowsLive ? "Workflow backends live" : "Dispatch log reads"}
        description="Showing automation_dispatches. No secrets in request hashes; live Meta/WA send and embedded n8n stay fail-closed."
      />
      <FilterBar
        submitLabel="Filter"
        ariaLabel="Filter automation logs"
        clearHref="/admin/automation"
      >
        <Input
          name="workflow_key"
          defaultValue={workflowKey ?? ""}
          placeholder="Workflow key"
          aria-label="Workflow key"
          className="min-w-[10rem] flex-1 font-mono text-xs"
        />
        <select
          name="status"
          defaultValue={status ?? ""}
          aria-label="Status"
          className="h-10 rounded-md border border-border bg-bg-elevated px-3 text-sm"
        >
          <option value="">All statuses</option>
          <option value="queued">queued</option>
          <option value="sent">sent</option>
          <option value="failed">failed</option>
          <option value="skipped">skipped</option>
        </select>
      </FilterBar>
      <p className="text-xs text-ink-muted tabular-nums">
        {total} dispatch{total === 1 ? "" : "es"}
      </p>
      <DataTable
        columns={[
          { key: "when", label: "When" },
          { key: "org", label: "Org" },
          { key: "workflow", label: "Workflow" },
          { key: "status", label: "Status" },
          { key: "attempt", label: "Attempt" },
        ]}
        rows={rows.map((row) => ({
          when: formatIso(row.created_at),
          org: <span className="font-mono text-xs">{shortId(row.organization_id)}</span>,
          workflow: <span className="font-mono text-xs">{row.workflow_key}</span>,
          status: <StatusChip value={row.status} />,
          attempt: <span className="tabular-nums">{row.attempt}</span>,
        }))}
        empty="0 automation dispatches recorded."
      />
      <Pagination
        page={page}
        total={total}
        pageSize={pageSize()}
        basePath="/admin/automation"
        query={{ status, workflow_key: workflowKey }}
      />
    </div>
  );
}
