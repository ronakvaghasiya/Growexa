import { Input } from "@growexa/ui";
import { DataTable, Pagination } from "@/components/data-table";
import { FilterBar } from "@/components/filter-bar";
import { InlineNotice, PageHeader } from "@/components/gated-panel";
import { StatusChip } from "@/components/status-chip";
import { listAutomationDispatches, pageSize } from "@/lib/admin-data";
import { formatIso, shortId } from "@/lib/admin-format";
import { isAdminFeatureEnabled } from "@/lib/feature-flags";
import { requireAdminSession } from "@/lib/session";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminSession("admin:automation:read");
  const params = await searchParams;
  const page = Number(typeof params.page === "string" ? params.page : "1") || 1;
  const status = typeof params.status === "string" ? params.status : undefined;
  const live = isAdminFeatureEnabled("automationWorkflowsLive");
  const { rows, total } = await listAutomationDispatches({ page, status });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Automation logs"
        description="Outbound automation dispatch receipts. Retries and licensed workflow ops stay gated."
      />
      <InlineNotice
        badge={live ? "Live" : "Read-only"}
        title={live ? "Workflow backends live" : "Dispatch log read-only"}
        description="Showing automation_dispatches only. No secrets in request hashes; live send stays fail-closed."
      />
      <FilterBar
        submitLabel="Filter"
        ariaLabel="Filter automation logs"
        clearHref="/admin/automation"
      >
        <Input
          name="status"
          defaultValue={status ?? ""}
          placeholder="Status"
          aria-label="Status"
          className="min-w-[8rem] max-w-[12rem]"
        />
      </FilterBar>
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
        empty="No automation dispatches recorded."
      />
      <Pagination
        page={page}
        total={total}
        pageSize={pageSize()}
        basePath="/admin/automation"
        query={{ status }}
      />
    </div>
  );
}
