import { Input } from "@growexa/ui";
import { DataTable, Pagination } from "@/components/data-table";
import { FilterBar } from "@/components/filter-bar";
import { InlineNotice, PageHeader } from "@/components/gated-panel";
import { StatusChip } from "@/components/status-chip";
import {
  listAiCreditAccounts,
  listAiCreditLedger,
  pageSize,
} from "@/lib/admin-data";
import { formatIso, shortId } from "@/lib/admin-format";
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
  const orgId = typeof params.organization_id === "string" ? params.organization_id : undefined;
  const live = isAdminFeatureEnabled("aiCreditsLive");
  const [accounts, ledger] = await Promise.all([
    listAiCreditAccounts({ page: 1 }),
    listAiCreditLedger({ page, organizationId: orgId }),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI credits"
        description="Tenant credit balances and append-only ledger. Adjustments stay off until credits ops are approved."
      />
      <InlineNotice
        badge={live ? "Live" : "Read-only"}
        title={live ? "Credit adjustments enabled" : "Adjustments unavailable"}
        description={
          live
            ? "Ledger writes are permitted for this environment."
            : "Showing real account/ledger rows only. Manual grants require an audited RPC + aiCreditsLive."
        }
      />

      <h2 className="font-display text-lg font-semibold">Accounts</h2>
      <DataTable
        columns={[
          { key: "org", label: "Organization" },
          { key: "balance", label: "Balance" },
          { key: "reserved", label: "Reserved" },
          { key: "updated", label: "Updated" },
        ]}
        rows={accounts.rows.map((row) => ({
          org: <span className="font-mono text-xs">{shortId(row.organization_id)}</span>,
          balance: <span className="tabular-nums">{row.balance}</span>,
          reserved: <span className="tabular-nums">{row.reserved}</span>,
          updated: formatIso(row.updated_at),
        }))}
        empty="No credit accounts (empty until Studio usage)."
      />

      <h2 className="font-display text-lg font-semibold">Ledger</h2>
      <FilterBar
        submitLabel="Filter"
        ariaLabel="Filter credit ledger"
        clearHref="/admin/ai-credits"
      >
        <Input
          name="organization_id"
          defaultValue={orgId ?? ""}
          placeholder="Organization id"
          aria-label="Organization id"
          className="min-w-[16rem] flex-1 font-mono text-xs"
        />
      </FilterBar>
      <DataTable
        columns={[
          { key: "when", label: "When" },
          { key: "org", label: "Org" },
          { key: "type", label: "Type" },
          { key: "amount", label: "Amount" },
        ]}
        rows={ledger.rows.map((row) => ({
          when: formatIso(row.created_at),
          org: <span className="font-mono text-xs">{shortId(row.organization_id)}</span>,
          type: <StatusChip value={row.tx_type} />,
          amount: <span className="tabular-nums">{row.amount}</span>,
        }))}
        empty="No ledger rows."
      />
      <Pagination
        page={page}
        total={ledger.total}
        pageSize={pageSize()}
        basePath="/admin/ai-credits"
        query={{ organization_id: orgId }}
      />
    </div>
  );
}
