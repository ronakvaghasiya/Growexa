import type { Metadata } from "next";
import { Badge, EmptyState } from "@growexa/ui";
import { MetricGrid } from "@/components/analytics/metric-grid";
import { emptyCreatorSnapshot, getAnalyticsGateBanner } from "@/lib/analytics/service";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Creator analytics" };

export default async function CreatorAnalyticsPage() {
  const workspace = await requireDashboardWorkspace("/app/creator/analytics");
  const banner = getAnalyticsGateBanner();
  const live = isFeatureEnabled("analyticsLive");
  const snap = emptyCreatorSnapshot(
    workspace.active.organizationId,
    "2026-01-01T00:00:00.000Z",
    new Date().toISOString(),
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Creator analytics</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Automation outcomes from authorized org data. Reach/impressions stay unavailable without
          Meta insights credentials.
        </p>
      </div>

      <Badge variant={banner.metaLive ? "success" : "warning"}>
        Meta insights {banner.metaLive ? "live" : "gated"}
      </Badge>

      {!live ? (
        <EmptyState
          title="Analytics unavailable"
          description="Creator analytics unlocks when analytics is enabled for this environment."
        />
      ) : (
        <MetricGrid metrics={snap.metrics} />
      )}
    </div>
  );
}
