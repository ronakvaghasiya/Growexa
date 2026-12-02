import type { Metadata } from "next";
import { GatedPanel } from "@/components/gated-panel";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Campaign budget calculator" };

export default async function BrandRegionalMediaBudgetPage() {
  await requireDashboardWorkspace("/app/brand/regional-media/budget");
  const live = isFeatureEnabled("regionalMediaLive");

  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-semibold">Budget calculator</h1>
      <p className="text-sm text-ink-muted">
        Server recomputes INR minor units, fee breakdown, and quote expiry. GST stays honest until CA
        review.
      </p>
      <GatedPanel
        title={live ? "No active quote" : "Budget calculator gated"}
        description={
          live
            ? "Submit line items via /api/regional-media/budget. GST not calculated pending B-GST-2."
            : "Quotes stay unavailable until regional media activation is approved."
        }
        badge={live ? "Empty" : "Unavailable"}
      />
    </div>
  );
}
