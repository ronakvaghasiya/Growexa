import type { Metadata } from "next";
import { Badge, EmptyState } from "@growexa/ui";
import { MetricGrid } from "@/components/analytics/metric-grid";
import { emptyBrandSnapshot, getAnalyticsGateBanner } from "@/lib/analytics/service";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Brand analytics" };

export default async function BrandAnalyticsPage() {
  const workspace = await requireDashboardWorkspace("/app/brand/analytics");
  const banner = getAnalyticsGateBanner();
  const live = isFeatureEnabled("analyticsLive");
  const snap = emptyBrandSnapshot(
    workspace.active.organizationId,
    "2026-01-01T00:00:00.000Z",
    new Date().toISOString(),
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Brand analytics</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Campaign spend reconciles with ledger inputs. Estimated reach is labeled; never mixed with
          verified totals.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Badge variant={banner.ga4Live ? "success" : "warning"}>
          GA4 {banner.ga4Live ? "live" : "gated"}
        </Badge>
        <Badge variant={banner.metaLive ? "success" : "warning"}>
          Meta {banner.metaLive ? "live" : "gated"}
        </Badge>
      </div>

      {!live ? (
        <EmptyState
          title="Analytics unavailable"
          description="Brand analytics unlocks when analytics is enabled for this environment."
        />
      ) : (
        <MetricGrid metrics={snap.metrics} />
      )}
    </div>
  );
}
