import type { Metadata } from "next";
import { GatedPanel } from "@/components/gated-panel";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Regional media reports" };

export default async function BrandRegionalMediaReportsPage() {
  await requireDashboardWorkspace("/app/brand/regional-media/reports");
  const live = isFeatureEnabled("regionalMediaLive");

  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-semibold">Campaign reports</h1>
      <p className="text-sm text-ink-muted">
        Tenant-scoped metrics with verified vs self-reported labels. Missing reach stays null — never
        fabricated.
      </p>
      <GatedPanel
        title={live ? "No report rows" : "Reports gated"}
        description={
          live
            ? "Honest empty — only submitted tenant-scoped metrics will appear."
            : "Report schema ships; live queries stay off until regional media activation."
        }
        badge={live ? "Empty" : "Unavailable"}
      />
    </div>
  );
}
