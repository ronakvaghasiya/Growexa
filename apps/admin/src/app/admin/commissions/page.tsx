import { DataTable, Pagination } from "@/components/data-table";
import { InlineNotice, PageHeader } from "@/components/gated-panel";
import { StatusChip } from "@/components/status-chip";
import { listCommissionRules, pageSize } from "@/lib/admin-data";
import { formatBps, formatIso, shortId } from "@/lib/admin-format";
import { isAdminFeatureEnabled } from "@/lib/feature-flags";
import { requireAdminSession } from "@/lib/session";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminSession("admin:billing:write");
  const params = await searchParams;
  const page = Number(typeof params.page === "string" ? params.page : "1") || 1;
  const live = isAdminFeatureEnabled("marketplaceLive");
  const { rows, total } = await listCommissionRules({ page });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Commissions"
        description="Campaign commission rule versions. No retroactive fee UI."
      />
      <InlineNotice
        badge={live ? "Live" : "Read-only"}
        title={live ? "Commission writes enabled" : "Rule edits gated"}
        description="Showing campaign_commission_rules. Snapshots/settlements appear under payouts once earned."
      />
      <DataTable
        columns={[
          { key: "name", label: "Rule" },
          { key: "org", label: "Scope" },
          { key: "fee", label: "Fee" },
          { key: "version", label: "Version" },
          { key: "active", label: "Active" },
          { key: "from", label: "Effective" },
        ]}
        rows={rows.map((row) => ({
          name: row.name,
          org: row.organization_id ? (
            <span className="font-mono text-xs">{shortId(row.organization_id)}</span>
          ) : (
            "Global"
          ),
          fee: <span className="tabular-nums">{formatBps(row.fee_bps)}</span>,
          version: <span className="tabular-nums">{row.version}</span>,
          active: <StatusChip value={row.active ? "active" : "disabled"} />,
          from: formatIso(row.effective_from),
        }))}
        empty="No commission rules seeded."
      />
      <Pagination page={page} total={total} pageSize={pageSize()} basePath="/admin/commissions" />
    </div>
  );
}
