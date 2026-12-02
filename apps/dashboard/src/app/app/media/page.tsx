import type { Metadata } from "next";
import { GatedPanel } from "@/components/gated-panel";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Media page registration" };

export default async function MediaOwnerHomePage() {
  await requireDashboardWorkspace("/app/media");
  const live = isFeatureEnabled("regionalMediaLive");

  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-semibold">Media pages</h1>
      <p className="text-sm text-ink-muted">
        Register regional media pages with validated handles/URLs. Unpublished until ownership
        review; duplicates blocked.
      </p>
      <GatedPanel
        title={live ? "No pages registered" : "Registration gated"}
        description={
          live
            ? "Submit via /api/regional-media/register. Pages stay draft/pending_review until admin verification."
            : "Owner registration scaffolding is ready; live submits stay off until regionalMediaLive."
        }
        badge={live ? "Empty" : "MVP-deferred"}
      />
    </div>
  );
}
