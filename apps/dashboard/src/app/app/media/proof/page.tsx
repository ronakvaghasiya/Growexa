import type { Metadata } from "next";
import { GatedPanel } from "@/components/gated-panel";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Publication proof" };

export default async function MediaProofPage() {
  await requireDashboardWorkspace("/app/media/proof");
  const live = isFeatureEnabled("regionalMediaLive");

  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-semibold">Publication proof</h1>
      <p className="text-sm text-ink-muted">
        Submit https publication links with optional private evidence. Audited accept/reject.
      </p>
      <GatedPanel
        title={live ? "No proofs submitted" : "Proof submission gated"}
        description={
          live
            ? "Honest empty — proofs attach to accepted bookings only."
            : "Proof schema ships; live submit stays off until regional media activation."
        }
        badge={live ? "Empty" : "Not live — pending provider approval"}
      />
    </div>
  );
}
