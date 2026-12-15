import type { Metadata } from "next";
import { GatedPanel } from "@/components/gated-panel";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Media services & pricing" };

export default async function MediaServicesPage() {
  await requireDashboardWorkspace("/app/media/services");
  const live = isFeatureEnabled("regionalMediaLive");

  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-semibold">Services & pricing</h1>
      <p className="text-sm text-ink-muted">
        INR minor-unit offers with versioning. Publish requires ownership verification and published
        page status.
      </p>
      <GatedPanel
        title={live ? "No service listings" : "Services gated"}
        description={
          live
            ? "Honest empty — create draft offers after your page is verified."
            : "Pricing schema ships; publish flows stay off until regional media activation."
        }
        badge={live ? "Empty" : "Not live — pending provider approval"}
      />
    </div>
  );
}
