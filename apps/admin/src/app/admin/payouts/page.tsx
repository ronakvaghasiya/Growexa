import { Input } from "@growexa/ui";
import { DataTable, Pagination } from "@/components/data-table";
import { FilterBar } from "@/components/filter-bar";
import { InlineNotice, PageHeader } from "@/components/gated-panel";
import { StatusChip } from "@/components/status-chip";
import {
  listCampaignSettlements,
  listMarketplaceEarnings,
  pageSize,
} from "@/lib/admin-data";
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
  const [earnings, settlements] = await Promise.all([
    listMarketplaceEarnings({ page, status }),
    listCampaignSettlements({ page: 1, status }),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payouts"
        description="Earnings ledger + campaign settlements. No internal escrow — provider-backed only."
      />
      <InlineNotice
        badge={live ? "Provider live" : "Read-only"}
        title={live ? "Payout rail available" : "Payout execution unavailable"}
        description="Showing marketplace_earnings_ledger and campaign_settlements. Empty until marketplace/campaigns settle."
      />

      <h2 className="font-display text-lg font-semibold">Marketplace earnings</h2>
      <FilterBar submitLabel="Filter" ariaLabel="Filter earnings" clearHref="/admin/payouts">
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
          { key: "fee", label: "Fee" },
          { key: "status", label: "Status" },
        ]}
        rows={earnings.rows.map((row) => ({
          when: formatIso(row.created_at),
          org: <span className="font-mono text-xs">{shortId(row.organization_id)}</span>,
          amount: (
            <span className="tabular-nums">{formatInrMinor(row.amount_minor, row.currency)}</span>
          ),
          fee: (
            <span className="tabular-nums">{formatInrMinor(row.fee_minor, row.currency)}</span>
          ),
          status: <StatusChip value={row.status} />,
        }))}
        empty="No marketplace earnings rows."
      />
      <Pagination
        page={page}
        total={earnings.total}
        pageSize={pageSize()}
        basePath="/admin/payouts"
        query={{ status }}
      />

      <h2 className="font-display text-lg font-semibold">Campaign settlements</h2>
      <DataTable
        columns={[
          { key: "when", label: "When" },
          { key: "campaign", label: "Campaign" },
          { key: "org", label: "Org" },
          { key: "amount", label: "Amount" },
          { key: "status", label: "Status" },
        ]}
        rows={settlements.rows.map((row) => ({
          when: formatIso(row.created_at),
          campaign: <span className="font-mono text-xs">{shortId(row.campaign_id)}</span>,
          org: <span className="font-mono text-xs">{shortId(row.organization_id)}</span>,
          amount: (
            <span className="tabular-nums">{formatInrMinor(row.amount_minor, row.currency)}</span>
          ),
          status: <StatusChip value={row.status} />,
        }))}
        empty="No campaign settlements."
      />
    </div>
  );
}
