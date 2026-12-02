import type { Metadata } from "next";
import { Badge, EmptyState } from "@growexa/ui";
import { MetricGrid } from "@/components/analytics/metric-grid";
import { PageHeader } from "@/components/crm/page-header";
import {
  emptyAgencySnapshot,
  emptyRevenueMetrics,
  getAnalyticsGateBanner,
  previewWeeklyReport,
} from "@/lib/analytics/service";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Analytics" };

export default async function AgencyAnalyticsPage() {
  const workspace = await requireDashboardWorkspace("/app/analytics");
  const orgId = workspace.active.organizationId;
  const banner = getAnalyticsGateBanner();
  const from = "2026-01-01T00:00:00.000Z";
  const to = new Date().toISOString();
  const agency = emptyAgencySnapshot(orgId, from, to);
  const revenue = emptyRevenueMetrics(orgId);
  const weekly = previewWeeklyReport(orgId, "Asia/Kolkata");

  return (
    <div className="space-y-8">
      <PageHeader
        title="Agency analytics"
        description="Verified lead + client-grant aggregates only. GA4, Meta insights, and email delivery stay gated until credentials and approvals."
      />

      <div className="flex flex-wrap gap-2">
        <Badge variant={banner.ga4Live ? "success" : "warning"}>
          GA4 {banner.ga4Live ? "live" : "gated"}
        </Badge>
        <Badge variant={banner.metaLive ? "success" : "warning"}>
          Meta insights {banner.metaLive ? "live" : "gated"}
        </Badge>
        <Badge variant={banner.emailLive ? "success" : "warning"}>
          Report email {banner.emailLive ? "live" : "gated"}
        </Badge>
      </div>

      {!banner.enabled ? (
        <EmptyState
          title="Analytics unavailable"
          description="Analytics is unavailable in this environment. No fabricated metrics are shown."
        />
      ) : (
        <>
          <section className="space-y-3">
            <h2 className="font-display text-lg font-semibold">Client-authorized rollups</h2>
            <p className="text-sm text-ink-muted">
              Empty until analytics_client_grants + lead rows exist — never invents cross-client totals.
            </p>
            <MetricGrid metrics={agency.metrics} />
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-lg font-semibold">Revenue (ledger)</h2>
            <p className="text-sm text-ink-muted">
              Recognized subscription revenue only; marketplace GMV stays unavailable.
            </p>
            <MetricGrid metrics={revenue.metrics} />
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-lg font-semibold">Weekly report preview</h2>
            {weekly ? (
              <p className="text-sm text-ink-muted">
                Period <code>{weekly.periodKey}</code> · sources: {weekly.sourceLabels.join(", ")} ·
                PDF export available via authorized snapshot API.
              </p>
            ) : (
              <EmptyState title="No weekly preview" description="Analytics flag off or invalid TZ." />
            )}
          </section>

          {banner.reasons.length > 0 ? (
            <div className="rounded-md bg-bg-muted p-3 text-xs text-ink-muted">
              <p className="font-medium text-ink">Provider gates</p>
              <ul className="mt-1 list-disc pl-4">
                {banner.reasons.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
