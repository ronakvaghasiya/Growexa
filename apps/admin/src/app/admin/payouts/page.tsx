import { Button, Input } from "@growexa/ui";
import { DataTable, Pagination } from "@/components/data-table";
import { FilterBar } from "@/components/filter-bar";
import { InlineNotice, GatedPanel, PageHeader } from "@/components/gated-panel";
import { StatusChip } from "@/components/status-chip";
import {
  listCampaignSettlements,
  listMarketplaceEarnings,
  listSettlementNotes,
  pageSize,
} from "@/lib/admin-data";
import { formatInrMinor, formatIso, shortId } from "@/lib/admin-format";
import { ADMIN_FEATURE_FLAGS } from "@/lib/feature-flags";
import { adminCreateSettlementNoteAction } from "@/lib/settlement-note-actions";
import { requireAdminSession } from "@/lib/session";
import { adminSupabaseReady } from "@/lib/supabase";

const EARNINGS_STATUSES = ["pending", "settled", "failed", "canceled"] as const;
const SETTLEMENT_STATUSES = [
  "pending",
  "provider_submitted",
  "confirmed",
  "failed",
  "canceled",
] as const;

function payoutLabel(providerRef: string | null, status: string): string {
  if (!providerRef) return "estimated / no provider ref";
  if (status === "settled" || status === "confirmed") return "provider ref present";
  return "provider ref pending";
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminSession("admin:finance:write");
  const params = await searchParams;
  const page = Number(typeof params.page === "string" ? params.page : "1") || 1;
  const status = typeof params.status === "string" ? params.status : undefined;
  const orgId = typeof params.organization_id === "string" ? params.organization_id : undefined;
  const campaignId = typeof params.campaign_id === "string" ? params.campaign_id : undefined;
  const noted = params.noted === "1";
  const noteKind = typeof params.kind === "string" ? params.kind : "estimated";
  const error = typeof params.error === "string" ? params.error : undefined;
  const providerLive = ADMIN_FEATURE_FLAGS.paymentsProvider;

  if (!ADMIN_FEATURE_FLAGS.payoutsReadLive) {
    return (
      <div className="space-y-6">
        <PageHeader title="Payouts" description="Earnings ledger + campaign settlements." />
        <GatedPanel
          title="Payouts unavailable"
          description="Payout read flag is off. No invented settlement totals."
          badge="Unavailable"
        />
      </div>
    );
  }

  if (!adminSupabaseReady()) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Payouts"
          description="Earnings ledger + campaign settlements. No internal escrow."
        />
        <p className="text-sm text-ink-muted">Database unconfigured — cannot load payouts.</p>
      </div>
    );
  }

  const [earnings, settlements, notes] = await Promise.all([
    listMarketplaceEarnings({ page, status, organizationId: orgId }),
    listCampaignSettlements({ page: 1, status, organizationId: orgId, campaignId }),
    listSettlementNotes({ page: 1, organizationId: orgId }),
  ]);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Payouts"
        description="Earnings ledger + campaign settlements. Empty = ₹0. No internal escrow — provider-backed payouts stay off until paymentsProvider is enabled."
      />
      <InlineNotice
        badge={providerLive ? "Provider live" : "Reads only"}
        title={providerLive ? "Payout rail available" : "Payout execution unavailable — no Razorpay paid-out claim"}
        description="Rows are schema reads only. Status alone ≠ Razorpay success. Without provider_ref, treat amounts as estimated / unpaid via provider."
      />
      {noted ? (
        <InlineNotice
          badge="Recorded"
          title={`${noteKind === "manual" ? "Manual" : "Estimated"} settlement note recorded`}
          description="Note appended only — ledger status and provider payouts were not changed."
        />
      ) : null}
      {error ? (
        <InlineNotice
          badge="Error"
          title="Note failed"
          description={`Reason: ${error}. No payout was attempted.`}
        />
      ) : null}

      <FilterBar submitLabel="Filter" ariaLabel="Filter payouts" clearHref="/admin/payouts">
        <Input
          name="organization_id"
          defaultValue={orgId ?? ""}
          placeholder="Organization id"
          aria-label="Organization id"
          className="min-w-[14rem] flex-1 font-mono text-xs"
        />
        <Input
          name="campaign_id"
          defaultValue={campaignId ?? ""}
          placeholder="Campaign id"
          aria-label="Campaign id"
          className="min-w-[12rem] max-w-[16rem] font-mono text-xs"
        />
        <select
          name="status"
          defaultValue={status ?? ""}
          aria-label="Status"
          className="h-10 rounded-md border border-border bg-bg-elevated px-3 text-sm"
        >
          <option value="">All statuses</option>
          {[...new Set([...EARNINGS_STATUSES, ...SETTLEMENT_STATUSES])].map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </FilterBar>

      <section className="space-y-3" aria-labelledby="earnings-heading">
        <h2 id="earnings-heading" className="font-display text-lg font-semibold">
          Marketplace earnings
        </h2>
        <p className="text-xs text-ink-muted tabular-nums">
          {earnings.total} earnings row{earnings.total === 1 ? "" : "s"}
          {earnings.total === 0 ? " · ₹0 until marketplace settles" : ""}
        </p>
        <DataTable
          columns={[
            { key: "when", label: "When" },
            { key: "org", label: "Org" },
            { key: "amount", label: "Amount" },
            { key: "fee", label: "Fee" },
            { key: "status", label: "Status" },
            { key: "provider", label: "Provider" },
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
            provider: (
              <span className="text-xs text-ink-muted">{payoutLabel(row.provider_ref, row.status)}</span>
            ),
          }))}
          empty="0 marketplace earnings (₹0)."
        />
        <Pagination
          page={page}
          total={earnings.total}
          pageSize={pageSize()}
          basePath="/admin/payouts"
          query={{ status, organization_id: orgId, campaign_id: campaignId }}
        />
      </section>

      <section className="space-y-3" aria-labelledby="settlements-heading">
        <h2 id="settlements-heading" className="font-display text-lg font-semibold">
          Campaign settlements
        </h2>
        <p className="text-xs text-ink-muted tabular-nums">
          {settlements.total} settlement{settlements.total === 1 ? "" : "s"}
          {settlements.total === 0 ? " · ₹0 until campaigns settle" : ""}
        </p>
        <DataTable
          columns={[
            { key: "when", label: "When" },
            { key: "campaign", label: "Campaign" },
            { key: "org", label: "Org" },
            { key: "amount", label: "Amount" },
            { key: "status", label: "Status" },
            { key: "provider", label: "Provider" },
          ]}
          rows={settlements.rows.map((row) => ({
            when: formatIso(row.created_at),
            campaign: <span className="font-mono text-xs">{shortId(row.campaign_id)}</span>,
            org: <span className="font-mono text-xs">{shortId(row.organization_id)}</span>,
            amount: (
              <span className="tabular-nums">{formatInrMinor(row.amount_minor, row.currency)}</span>
            ),
            status: <StatusChip value={row.status} />,
            provider: (
              <span className="text-xs text-ink-muted">{payoutLabel(row.provider_ref, row.status)}</span>
            ),
          }))}
          empty="0 campaign settlements (₹0)."
        />
      </section>

      <section className="max-w-2xl space-y-3" aria-labelledby="settlement-note-heading">
        <h2 id="settlement-note-heading" className="font-display text-lg font-semibold">
          Manual settlement note
        </h2>
        <InlineNotice
          badge={providerLive ? "Manual or estimated" : "Estimated only"}
          title="Notes are not payouts"
          description={
            providerLive
              ? "Append an ops note without calling Razorpay. Prefer estimated unless reconciling a known offline transfer."
              : "paymentsProvider is off — notes are labeled estimated. They do not mark rows paid-out via Razorpay."
          }
        />
        <form action={adminCreateSettlementNoteAction} className="space-y-3 rounded-md border border-border p-4">
          <Input
            name="organization_id"
            placeholder="Organization UUID (or leave blank if linking a row)"
            aria-label="Organization id"
            className="font-mono text-xs"
            defaultValue={orgId ?? ""}
          />
          <Input
            name="earnings_ledger_id"
            placeholder="Earnings ledger UUID (optional)"
            aria-label="Earnings ledger id"
            className="font-mono text-xs"
          />
          <Input
            name="campaign_settlement_id"
            placeholder="Campaign settlement UUID (optional)"
            aria-label="Campaign settlement id"
            className="font-mono text-xs"
          />
          <Input
            name="amount_minor"
            placeholder="Amount paise (optional)"
            aria-label="Amount minor"
          />
          {providerLive ? (
            <label className="block text-sm">
              Kind
              <select
                name="kind"
                defaultValue="estimated"
                className="ml-2 h-9 rounded-md border border-border bg-bg-elevated px-2 text-sm"
              >
                <option value="estimated">Estimated</option>
                <option value="manual">Manual</option>
              </select>
            </label>
          ) : (
            <input type="hidden" name="kind" value="estimated" />
          )}
          <Input name="note" placeholder="Note (required, no PII)" aria-label="Settlement note" required />
          <Button type="submit" size="sm">
            Record note
          </Button>
        </form>
      </section>

      <section className="space-y-3" aria-labelledby="notes-list-heading">
        <h2 id="notes-list-heading" className="font-display text-lg font-semibold">
          Settlement notes
        </h2>
        <p className="text-xs text-ink-muted tabular-nums">
          {notes.total} note{notes.total === 1 ? "" : "s"}
        </p>
        <DataTable
          columns={[
            { key: "when", label: "When" },
            { key: "kind", label: "Kind" },
            { key: "org", label: "Org" },
            { key: "amount", label: "Amount" },
            { key: "note", label: "Note", className: "max-w-[20rem] truncate" },
          ]}
          rows={notes.rows.map((row) => ({
            when: formatIso(row.created_at),
            kind: <StatusChip value={row.kind} />,
            org: (
              <span className="font-mono text-xs">
                {row.organization_id ? shortId(row.organization_id) : "—"}
              </span>
            ),
            amount:
              row.amount_minor == null ? (
                "—"
              ) : (
                <span className="tabular-nums">
                  {formatInrMinor(row.amount_minor, row.currency)}
                </span>
              ),
            note: row.note,
          }))}
          empty="0 settlement notes."
        />
      </section>
    </div>
  );
}
