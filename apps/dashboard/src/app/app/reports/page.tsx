import type { Metadata } from "next";
import { EmptyState, Input } from "@growexa/ui";
import { PageHeader } from "@/components/crm/page-header";
import { getLeadAnalytics } from "@/lib/crm/leads-data";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Reports" };

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const workspace = await requireDashboardWorkspace("/app/reports");
  const params = await searchParams;
  const fromRaw = typeof params.from === "string" ? params.from : undefined;
  const toRaw = typeof params.to === "string" ? params.to : undefined;
  const from = fromRaw ? new Date(fromRaw) : undefined;
  const to = toRaw ? new Date(`${toRaw}T23:59:59.999Z`) : undefined;

  const { analytics, available } = await getLeadAnalytics(workspace.active.organizationId, {
    from: from && !Number.isNaN(from.getTime()) ? from : undefined,
    to: to && !Number.isNaN(to.getTime()) ? to : undefined,
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Lead analytics"
        description="Counts, source mix, conversion (won/(won+lost)), median first-response hours. Empty when no data — never fabricated."
      />

      <form method="get" className="flex flex-wrap items-end gap-2">
        <label className="grid gap-1 text-sm">
          <span className="text-ink-muted">From</span>
          <Input type="date" name="from" defaultValue={fromRaw ?? ""} />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="text-ink-muted">To</span>
          <Input type="date" name="to" defaultValue={toRaw ?? ""} />
        </label>
        <button
          type="submit"
          className="h-10 rounded-md border border-border bg-bg-elevated px-3 text-sm"
        >
          Apply
        </button>
      </form>

      <div className="rounded-md bg-bg-muted p-3 text-xs text-ink-muted">
        <p>
          <strong>lead_count</strong>: leads with created_at in range.{" "}
          <strong>conversion_rate</strong>: won / (won + lost); null if none closed.{" "}
          <strong>median_first_response_hours</strong>: median(contacted_at − created_at); null if no
          contacted samples.
        </p>
      </div>

      {!available ? (
        <EmptyState title="Analytics unavailable" description="Supabase unconfigured or query failed." />
      ) : analytics.leadCount === 0 ? (
        <EmptyState title="No lead activity in range" description="Adjust dates or create leads first." />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2">
          <Metric label="Leads" value={String(analytics.leadCount)} />
          <Metric
            label="Conversion"
            value={
              analytics.conversionRate == null
                ? "—"
                : `${Math.round(analytics.conversionRate * 1000) / 10}%`
            }
          />
          <Metric
            label="Median first response (hours)"
            value={
              analytics.medianFirstResponseHours == null
                ? "—"
                : String(Math.round(analytics.medianFirstResponseHours * 10) / 10)
            }
          />
          <div>
            <h2 className="text-sm font-medium text-ink-muted">By source</h2>
            <ul className="mt-2 space-y-1 text-sm">
              {Object.entries(analytics.bySource).map(([k, v]) => (
                <li key={k} className="flex justify-between border-b border-border py-1">
                  <span>{k}</span>
                  <span>{v}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="text-sm font-medium text-ink-muted">By stage</h2>
            <ul className="mt-2 space-y-1 text-sm">
              {Object.entries(analytics.byStatus).map(([k, v]) => (
                <li key={k} className="flex justify-between border-b border-border py-1">
                  <span className="capitalize">{k}</span>
                  <span>{v}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-b border-border py-2">
      <div className="text-sm text-ink-muted">{label}</div>
      <div className="font-display text-2xl font-semibold">{value}</div>
    </div>
  );
}
