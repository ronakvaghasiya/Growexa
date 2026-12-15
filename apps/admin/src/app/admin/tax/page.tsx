import Link from "next/link";
import { Badge, Input } from "@growexa/ui";
import { DataTable } from "@/components/data-table";
import { FilterBar } from "@/components/filter-bar";
import { InlineNotice, GatedPanel, PageHeader } from "@/components/gated-panel";
import { StatusChip } from "@/components/status-chip";
import { ADMIN_FEATURE_FLAGS } from "@/lib/feature-flags";
import { formatInrMinor } from "@/lib/pnl-math";
import { requireAdminSession } from "@/lib/session";
import { adminSupabaseReady } from "@/lib/supabase";
import { loadTaxPlanningSnapshot, resolveTaxPeriod } from "@/lib/tax-data";

export default async function AdminTaxPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminSession("admin:finance:read");
  const params = await searchParams;
  const from = typeof params.from === "string" ? params.from : undefined;
  const to = typeof params.to === "string" ? params.to : undefined;

  if (!ADMIN_FEATURE_FLAGS.taxPlanningLive) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Tax"
          description="GST / tax reporting waits on CA approval and billing profiles."
        />
        <GatedPanel
          title="Tax unavailable"
          description="Tax rates and filings are blocked until CA review. billing_profiles may exist per tenant, but this console will not invent GST summaries."
          badge="Unavailable"
        />
      </div>
    );
  }

  if (!adminSupabaseReady()) {
    return (
      <div className="space-y-6">
        <PageHeader title="Tax" description="Period GST planning from invoice tax_minor." />
        <p className="text-sm text-ink-muted">Database unconfigured — cannot load tax planning.</p>
      </div>
    );
  }

  const period = resolveTaxPeriod({ from, to });
  const { snapshot, generatedAt, ready } = await loadTaxPlanningSnapshot(period);
  const exportHref = `/admin/tax/export?from=${encodeURIComponent(period.from)}&to=${encodeURIComponent(period.to)}`;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tax planning"
        description="Period GST / income-tax planning from real invoice tax fields. Filings stay Unavailable until CA advice is archived. No automatic filing."
        actions={
          <Link
            href={exportHref}
            className="inline-flex h-9 items-center rounded-md border border-border bg-bg-elevated px-3 text-sm font-medium text-ink hover:bg-bg-muted"
          >
            Export planning CSV
          </Link>
        }
      />
      <InlineNotice
        badge="Planning only"
        title="GST filings Unavailable"
        description="Collected GST and estimated reserves come from paid billing_invoices.tax_minor. Input credits and income-tax estimates stay Unavailable without expense GST breakdown + CA review. This is not a return."
      />
      <div className="flex flex-wrap gap-2">
        <Badge variant="muted">Generated {new Date(generatedAt).toLocaleString()}</Badge>
        <Badge variant="warning">Filing: Unavailable</Badge>
        <Badge variant="muted">{snapshot.periodLabel}</Badge>
        {!ready ? <Badge variant="warning">Supabase offline</Badge> : null}
      </div>

      <FilterBar submitLabel="Apply period" ariaLabel="Filter tax period" clearHref="/admin/tax">
        <Input name="from" type="date" defaultValue={period.from} aria-label="From date" />
        <Input name="to" type="date" defaultValue={period.to} aria-label="To date" />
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
        empty="No tax lines."
      />

      <section className="space-y-2" aria-labelledby="tax-assumptions">
        <h2 id="tax-assumptions" className="font-display text-lg font-semibold">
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
