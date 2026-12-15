import type { Metadata } from "next";
import { GatedPanel } from "@/components/gated-panel";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Media page registration" };

const NOT_LIVE = "Not live — pending provider approval";

export default async function MediaOwnerHomePage() {
  await requireDashboardWorkspace("/app/media");
  const live = isFeatureEnabled("regionalMediaLive");
  const reads = isFeatureEnabled("regionalMediaReadsLive");

  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-semibold">Media pages</h1>
      <p className="text-sm text-ink-muted">
        Register regional media pages with validated handles/URLs. Unpublished until ownership
        review; duplicates blocked. Production Gujarat CSV import requires an authorized source
        (SCRUM-227); local fixture CSV is for E2E only.
      </p>
      <GatedPanel
        title={live ? "No pages registered" : "Registration not live"}
        description={
          live
            ? "Submit via /api/regional-media/register. Pages stay draft/pending_review until admin verification."
            : reads
              ? "Owner registration submits stay gated. Read shell shows honest empty — zero pages ≠ invented directory."
              : "Owner registration submits stay off until regional media is enabled."
        }
        badge={live ? "Empty" : NOT_LIVE}
      />
    </div>
  );
}
