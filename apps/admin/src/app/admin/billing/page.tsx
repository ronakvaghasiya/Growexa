import { evaluateBillingGates } from "@growexa/billing/gates";
import { Input } from "@growexa/ui";
import { DataTable, Pagination } from "@/components/data-table";
import { FilterBar } from "@/components/filter-bar";
import { InlineNotice, PageHeader } from "@/components/gated-panel";
import { StatusChip } from "@/components/status-chip";
import { listBillingSubscriptions, pageSize } from "@/lib/admin-data";
import { formatIso, shortId } from "@/lib/admin-format";
import { isAdminFeatureEnabled } from "@/lib/feature-flags";
import { requireAdminSession } from "@/lib/session";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminSession("admin:billing:read");
  const params = await searchParams;
  const page = Number(typeof params.page === "string" ? params.page : "1") || 1;
  const status = typeof params.status === "string" ? params.status : undefined;
  const gates = evaluateBillingGates();
  const live = isAdminFeatureEnabled("billingLive") && gates.liveChargesAllowed;
  const { rows, total } = await listBillingSubscriptions({ page, status });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Billing"
        description="Subscription rows from schema. Live charges stay gated until provider keys + price approval."
      />
      <InlineNotice
        badge={live ? "Live" : "Unavailable"}
        title={live ? "Live charges allowed" : "Live charges unavailable"}
        description={
          live
            ? "Provider and price gates are cleared for this environment."
            : "Read-only subscription list. No fabricated MRR or charge actions."
        }
      />
      <FilterBar submitLabel="Filter" ariaLabel="Filter subscriptions" clearHref="/admin/billing">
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
          { key: "org", label: "Org" },
          { key: "plan", label: "Plan version" },
          { key: "status", label: "Status" },
          { key: "provider", label: "Provider" },
          { key: "period", label: "Period end" },
        ]}
        rows={rows.map((row) => ({
          org: <span className="font-mono text-xs">{shortId(row.organization_id)}</span>,
          plan: <span className="font-mono text-xs">{row.plan_version_id}</span>,
          status: <StatusChip value={row.status} />,
          provider: row.provider,
          period: formatIso(row.current_period_end),
        }))}
        empty="No subscriptions yet (expected until checkout goes live)."
      />
      <Pagination
        page={page}
        total={total}
        pageSize={pageSize()}
        basePath="/admin/billing"
        query={{ status }}
      />
    </div>
  );
}
