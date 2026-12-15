import Link from "next/link";
import { Badge } from "@growexa/ui";
import { InlineNotice, PageHeader } from "@/components/gated-panel";
import { StatusChip } from "@/components/status-chip";
import { DataTable } from "@/components/data-table";
import { formatCommercialValue, loadCommercialMetricsSnapshot } from "@/lib/commercial-metrics";
import { requireAdminSession } from "@/lib/session";

export default async function CommercialMetricsPage() {
  await requireAdminSession("admin:finance:read");
  const snap = await loadCommercialMetricsSnapshot();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Commercial metrics"
        description="Acquisition → activation → paid readiness from real tables. Empty ledgers show ₹0; missing ledgers show Unavailable — never invented GMV."
        actions={
          <Link href="/admin/settings" className="text-sm text-ink underline-offset-2 hover:underline">
            Provider checklist
          </Link>
        }
      />
      <InlineNotice
        badge={snap.ready ? "Schema-backed" : "Supabase offline"}
        title="₹0-honest ledger"
        description={
          snap.ready
            ? "Counts and paid-invoice sums come from live schema. Gross/net use schema-derived P&L (ex-GST). Agency fee / API INR cost stay Unavailable without those ledgers."
            : "Admin Supabase is not configured — zeros shown as placeholders, not claimed traffic."
        }
      />
      <div className="flex flex-wrap gap-2">
        <Badge variant="muted">Generated {new Date(snap.generatedAt).toLocaleString()}</Badge>
        <Badge variant="warning">Live charges off</Badge>
      </div>
      <DataTable
        columns={[
          { key: "metric", label: "Metric" },
          { key: "value", label: "Value" },
          { key: "provenance", label: "Provenance" },
          { key: "source", label: "Source" },
          { key: "note", label: "Note" },
        ]}
        rows={snap.lines.map((row) => ({
          metric: row.label,
          value: (
            <span className="font-medium tabular-nums text-ink">{formatCommercialValue(row)}</span>
          ),
          provenance: <StatusChip value={row.provenance} />,
          source: <span className="font-mono text-xs">{row.source}</span>,
          note: <span className="text-xs text-ink-muted">{row.note ?? "—"}</span>,
        }))}
        empty="No metrics."
      />
      <p className="text-xs text-ink-muted">
        Funnel events (`auth.signup`, `onboarding.completed`, `billing.subscription_intent`) land in
        `analytics_events` when analyticsLive + Supabase are up — they do not invent dashboard totals here.
      </p>
    </div>
  );
}
