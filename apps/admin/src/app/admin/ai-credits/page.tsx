import { Button, Input } from "@growexa/ui";
import { DataTable, Pagination } from "@/components/data-table";
import { FilterBar } from "@/components/filter-bar";
import { InlineNotice, GatedPanel, PageHeader } from "@/components/gated-panel";
import { StatusChip } from "@/components/status-chip";
import { adminGrantAiCreditsAction } from "@/lib/ai-credit-actions";
import { AI_CREDIT_GRANT_MAX } from "@/lib/ai-credit-validate";
import {
  listAiCreditAccounts,
  listAiCreditLedger,
  pageSize,
} from "@/lib/admin-data";
import { formatIso, shortId } from "@/lib/admin-format";
import { ADMIN_FEATURE_FLAGS } from "@/lib/feature-flags";
import { requireAdminSession } from "@/lib/session";
import { adminSupabaseReady } from "@/lib/supabase";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminSession("admin:finance:write");
  const params = await searchParams;
  const page = Number(typeof params.page === "string" ? params.page : "1") || 1;
  const orgId = typeof params.organization_id === "string" ? params.organization_id : undefined;
  const txType = typeof params.tx_type === "string" ? params.tx_type : undefined;
  const granted = params.granted === "1";
  const grantKind = typeof params.kind === "string" ? params.kind : "manual";
  const error = typeof params.error === "string" ? params.error : undefined;

  if (!ADMIN_FEATURE_FLAGS.aiCreditsLive) {
    return (
      <div className="space-y-6">
        <PageHeader title="AI credits" description="Tenant credit balances and ledger." />
        <GatedPanel
          title="AI credits unavailable"
          description="Credit schema or ops flag is off. No invented balances."
          badge="Unavailable"
        />
      </div>
    );
  }

  if (!adminSupabaseReady()) {
    return (
      <div className="space-y-6">
        <PageHeader title="AI credits" description="Tenant credit balances and append-only ledger." />
        <p className="text-sm text-ink-muted">Database unconfigured — cannot load credit accounts.</p>
      </div>
    );
  }

  const [accounts, ledger] = await Promise.all([
    listAiCreditAccounts({ page: 1, organizationId: orgId }),
    listAiCreditLedger({ page, organizationId: orgId, txType }),
  ]);

  return (
    <div className="space-y-8">
      <PageHeader
        title="AI credits"
        description="Tenant credit balances and append-only ledger from ai_credit_accounts / ai_credit_ledger. Empty tables show 0 rows — never invented balances."
      />
      <InlineNotice
        badge="Manual ledger"
        title="Schema-backed credits"
        description="Reads are live. Grants append to the credit ledger and are labeled manual/estimated — not Razorpay payment success. Card/provider top-ups stay off."
      />
      {granted ? (
        <InlineNotice
          badge="Recorded"
          title={`${grantKind === "estimated" ? "Estimated" : "Manual"} grant recorded`}
          description="Ledger append succeeded. This is not a payment confirmation."
        />
      ) : null}
      {error ? (
        <InlineNotice
          badge="Error"
          title="Grant failed"
          description={`Reason: ${error}. No payment was attempted.`}
        />
      ) : null}

      <section className="max-w-2xl space-y-3" aria-labelledby="credit-grant-heading">
        <h2 id="credit-grant-heading" className="font-display text-lg font-semibold">
          Manual grant
        </h2>
        <form action={adminGrantAiCreditsAction} className="space-y-3 rounded-md border border-border p-4">
          <Input
            name="organization_id"
            placeholder="Organization UUID"
            aria-label="Organization id"
            className="font-mono text-xs"
            required
          />
          <Input
            name="amount"
            placeholder={`Credits (1–${AI_CREDIT_GRANT_MAX})`}
            aria-label="Credit amount"
            required
          />
          <label className="block text-sm">
            Kind
            <select
              name="kind"
              defaultValue="manual"
              className="ml-2 h-9 rounded-md border border-border bg-bg-elevated px-2 text-sm"
            >
              <option value="manual">Manual</option>
              <option value="estimated">Estimated</option>
            </select>
          </label>
          <Input
            name="note"
            placeholder="Note (optional, no PII)"
            aria-label="Grant note"
          />
          <Button type="submit" size="sm">
            Record grant
          </Button>
          <p className="text-xs text-ink-muted">
            Writes an append-only grant row. Does not charge a card or call Razorpay.
          </p>
        </form>
      </section>

      <div className="space-y-3">
        <h2 className="font-display text-lg font-semibold">Accounts</h2>
        <p className="text-xs text-ink-muted tabular-nums">
          {accounts.total} account{accounts.total === 1 ? "" : "s"}
        </p>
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
          empty="0 credit accounts (empty until grants or Studio usage)."
        />
      </div>

      <div className="space-y-3">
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
          <select
            name="tx_type"
            defaultValue={txType ?? ""}
            aria-label="Transaction type"
            className="h-10 rounded-md border border-border bg-bg-elevated px-3 text-sm"
          >
            <option value="">All types</option>
            <option value="grant">grant</option>
            <option value="reserve">reserve</option>
            <option value="settle">settle</option>
            <option value="release">release</option>
          </select>
        </FilterBar>
        <p className="text-xs text-ink-muted tabular-nums">
          {ledger.total} ledger row{ledger.total === 1 ? "" : "s"}
        </p>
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
          empty="0 ledger rows."
        />
        <Pagination
          page={page}
          total={ledger.total}
          pageSize={pageSize()}
          basePath="/admin/ai-credits"
          query={{ organization_id: orgId, tx_type: txType }}
        />
      </div>
    </div>
  );
}
