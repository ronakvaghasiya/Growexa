import { Badge, Input } from "@growexa/ui";
import { DataTable } from "@/components/data-table";
import { FilterBar } from "@/components/filter-bar";
import { InlineNotice, GatedPanel, PageHeader } from "@/components/gated-panel";
import { StatusChip } from "@/components/status-chip";
import { ADMIN_FEATURE_FLAGS } from "@/lib/feature-flags";
import { loadPnlSnapshot, resolvePnlPeriod } from "@/lib/pnl-data";
import { formatInrMinor } from "@/lib/pnl-math";
import { requireAdminSession } from "@/lib/session";
import { adminSupabaseReady } from "@/lib/supabase";

export default async function AdminFinancePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminSession("admin:finance:read");
  const params = await searchParams;
  const from = typeof params.from === "string" ? params.from : undefined;
  const to = typeof params.to === "string" ? params.to : undefined;

  if (!ADMIN_FEATURE_FLAGS.pnlLive) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Profit & loss"
          description="Platform P&L requires a real finance ledger and CA review — never invent revenue."
        />
        <GatedPanel
          title="Profit & loss unavailable"
          description="No P&L numbers are shown. Revenue remains ₹0 until an approved ledger and financeLive gate exist. Billing event tables under Transactions are not a substitute for P&L."
          badge="Unavailable"
        />
      </div>
    );
  }

  if (!adminSupabaseReady()) {
    return (
      <div className="space-y-6">
        <PageHeader title="Profit & loss" description="Schema-derived P&L from invoices + expenses." />
        <p className="text-sm text-ink-muted">Database unconfigured — cannot load ledgers.</p>
      </div>
    );
  }

  const period = resolvePnlPeriod({ from, to });
  const { snapshot, generatedAt, ready } = await loadPnlSnapshot(period);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profit & loss"
        description="Derived from paid billing_invoices (ex-GST) and non-voided platform_expenses. Zeros are honest. Not CA-approved close — financeLive stays off."
      />
      <InlineNotice
        badge={ready ? "Schema-derived" : "Supabase offline"}
        title="Estimated rollup — not a statutory P&L"
        description="Recognized revenue excludes GST and pass-through GMV. Tax reserve and cash-in are separated. Estimated expenses do not reduce estimated net."
      />
      <div className="flex flex-wrap gap-2">
        <Badge variant="muted">Generated {new Date(generatedAt).toLocaleString()}</Badge>
        <Badge variant="warning">financeLive off</Badge>
        {period.from || period.to ? (
          <Badge variant="muted">
            Filter {period.from ?? "…"} → {period.to ?? "…"}
          </Badge>
        ) : (
          <Badge variant="muted">All dates</Badge>
        )}
      </div>

      <FilterBar submitLabel="Apply period" ariaLabel="Filter P&L period" clearHref="/admin/finance">
        <Input name="from" type="date" defaultValue={from ?? ""} aria-label="From date" />
        <Input name="to" type="date" defaultValue={to ?? ""} aria-label="To date" />
      </FilterBar>

      <DataTable
        columns={[
          { key: "line", label: "Line" },
          { key: "amount", label: "Amount" },
          { key: "provenance", label: "Provenance" },
          { key: "note", label: "Note" },
        ]}
        rows={snapshot.lines.map((row) => ({
          line: row.label,
          amount: (
            <span className="font-medium tabular-nums">{formatInrMinor(row.valueMinor)}</span>
          ),
          provenance: <StatusChip value={row.provenance} />,
          note: <span className="text-xs text-ink-muted">{row.note}</span>,
        }))}
        empty="No P&L lines."
      />

      <section className="space-y-2" aria-labelledby="pnl-assumptions">
        <h2 id="pnl-assumptions" className="font-display text-lg font-semibold">
          Assumptions
        </h2>
        <ul className="list-disc space-y-1 pl-5 text-sm text-ink-muted">
          {snapshot.assumptions.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
