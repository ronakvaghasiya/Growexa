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
  const anyApproved = rows.some((r) => r.prices_approved);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pricing"
        description="Integer minor-unit catalog. Public website stays inquiry-only until founder/CA approval."
      />
      <InlineNotice
        badge={anyApproved && live ? "Approved" : "Unavailable"}
        title={
          anyApproved && live
            ? "Approved prices may drive live charges"
            : "No live price claims"
        }
        description="Draft catalog rows may show amounts for operator review. Never publish unapproved prices to customers."
      />
      <DataTable
        columns={[
          { key: "plan", label: "Plan" },
          { key: "interval", label: "Interval" },
          { key: "minor", label: "Minor units" },
          { key: "display", label: "Display (draft)" },
          { key: "flag", label: "prices_approved" },
        ]}
        rows={rows.map((row) => ({
          plan: (
            <div>
              <div>{row.name}</div>
              <div className="font-mono text-xs text-ink-muted">{row.id}</div>
            </div>
          ),
          interval: row.interval,
          minor: <span className="tabular-nums font-mono text-xs">{row.amount_minor}</span>,
          display: (
            <span className="tabular-nums text-ink-muted">
              {formatInrMinor(row.amount_minor, row.currency)}
            </span>
          ),
          flag: <StatusChip value={row.prices_approved ? "approved" : "pending"} />,
        }))}
        empty="No pricing rows."
      />
      <Pagination page={page} total={total} pageSize={pageSize()} basePath="/admin/pricing" />
    </div>
  );
}
