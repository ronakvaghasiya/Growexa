import { Input } from "@growexa/ui";
import { DataTable, Pagination } from "@/components/data-table";
import { FilterBar } from "@/components/filter-bar";
import { InlineNotice, PageHeader } from "@/components/gated-panel";
import { StatusChip } from "@/components/status-chip";
import { listBillingRefunds, pageSize } from "@/lib/admin-data";
import { formatInrMinor, formatIso, shortId } from "@/lib/admin-format";
import { isAdminFeatureEnabled } from "@/lib/feature-flags";
import { requireAdminSession } from "@/lib/session";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminSession("admin:finance:write");
  const params = await searchParams;
  const page = Number(typeof params.page === "string" ? params.page : "1") || 1;
  const status = typeof params.status === "string" ? params.status : undefined;
  const live = isAdminFeatureEnabled("paymentsProvider");
  const { rows, total } = await listBillingRefunds({ page, status });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Refunds"
        description="Refund request rows from schema. Provider execution stays off until confirmation contracts exist."
      />
      <InlineNotice
        badge={live ? "Provider live" : "Read-only"}
        title={live ? "Refund execution path available" : "Refund execution unavailable"}
        description="Never mark success early. Amounts shown only from billing_refunds rows."
      />
      <FilterBar submitLabel="Filter" ariaLabel="Filter refunds" clearHref="/admin/refunds">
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
          { key: "amount", label: "Amount" },
          { key: "status", label: "Status" },
          { key: "reason", label: "Reason", className: "max-w-[16rem] truncate" },
        ]}
        rows={rows.map((row) => ({
          when: formatIso(row.created_at),
          org: <span className="font-mono text-xs">{shortId(row.organization_id)}</span>,
          amount: (
            <span className="tabular-nums">{formatInrMinor(row.amount_minor, row.currency)}</span>
          ),
          status: <StatusChip value={row.status} />,
          reason: row.reason,
        }))}
        empty="No refund requests."
      />
      <Pagination
        page={page}
        total={total}
        pageSize={pageSize()}
        basePath="/admin/refunds"
        query={{ status }}
      />
    </div>
  );
}
