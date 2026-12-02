import { DataTable, Pagination } from "@/components/data-table";
import { InlineNotice, PageHeader } from "@/components/gated-panel";
import { StatusChip } from "@/components/status-chip";
import { listBillingPlans, pageSize } from "@/lib/admin-data";
import { formatInrMinor } from "@/lib/admin-format";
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
  const live = isAdminFeatureEnabled("billingLive");
  const { rows, total } = await listBillingPlans({ page });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Subscription plans"
        description="Versioned plan catalog from billing_plan_versions. Draft amounts are not public list prices."
      />
      <InlineNotice
        badge={live ? "Live" : "Draft catalog"}
        title={live ? "Plan mutations live" : "Prices not approved for live charges"}
        description="Amount shown only when present in schema. prices_approved=false means catalog draft — do not treat as customer-facing pricing."
      />
      <DataTable
        columns={[
          { key: "code", label: "Code" },
          { key: "name", label: "Name" },
          { key: "interval", label: "Interval" },
          { key: "amount", label: "Amount (draft)" },
          { key: "approved", label: "Approved" },
          { key: "active", label: "Active" },
        ]}
        rows={rows.map((row) => ({
          code: <span className="font-mono text-xs">{row.code}</span>,
          name: `${row.name} v${row.version}`,
          interval: row.interval,
          amount: (
            <span className="tabular-nums">
              {row.prices_approved
                ? formatInrMinor(row.amount_minor, row.currency)
                : `${formatInrMinor(row.amount_minor, row.currency)} · draft`}
            </span>
          ),
          approved: <StatusChip value={row.prices_approved ? "approved" : "pending"} />,
          active: <StatusChip value={row.active ? "active" : "disabled"} />,
        }))}
        empty="No plan versions (migration not applied)."
      />
      <Pagination page={page} total={total} pageSize={pageSize()} basePath="/admin/plans" />
    </div>
  );
}
