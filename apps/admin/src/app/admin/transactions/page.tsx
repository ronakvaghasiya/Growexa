import { Input } from "@growexa/ui";
import { DataTable, Pagination } from "@/components/data-table";
import { FilterBar } from "@/components/filter-bar";
import { InlineNotice, PageHeader } from "@/components/gated-panel";
import { StatusChip } from "@/components/status-chip";
import { listBillingPaymentEvents, pageSize } from "@/lib/admin-data";
import { formatIso, shortId } from "@/lib/admin-format";
import { isAdminFeatureEnabled } from "@/lib/feature-flags";
import { requireAdminSession } from "@/lib/session";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminSession("admin:finance:read");
  const params = await searchParams;
  const page = Number(typeof params.page === "string" ? params.page : "1") || 1;
  const status = typeof params.status === "string" ? params.status : undefined;
  const live = isAdminFeatureEnabled("paymentsProvider");
  const { rows, total } = await listBillingPaymentEvents({ page, status });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Transactions"
        description="Payment/webhook event ledger. No card data or provider secrets in this UI."
      />
      <InlineNotice
        badge={live ? "Provider live" : "Read-only"}
        title={live ? "Payments provider enabled" : "Provider not live"}
        description="Rows are billing_payment_events only. Payload bodies are never rendered here."
      />
      <FilterBar
        submitLabel="Filter"
        ariaLabel="Filter transactions"
        clearHref="/admin/transactions"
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
          { key: "provider", label: "Provider" },
          { key: "type", label: "Event" },
          { key: "status", label: "Status" },
        ]}
        rows={rows.map((row) => ({
          when: formatIso(row.created_at),
          org: (
            <span className="font-mono text-xs">{shortId(row.organization_id)}</span>
          ),
          provider: row.provider,
          type: <span className="font-mono text-xs">{row.event_type}</span>,
          status: <StatusChip value={row.status} />,
        }))}
        empty="No payment events (expected until Razorpay webhooks fire)."
      />
      <Pagination
        page={page}
        total={total}
        pageSize={pageSize()}
        basePath="/admin/transactions"
        query={{ status }}
      />
    </div>
  );
}
