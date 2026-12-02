import type { Metadata } from "next";
import { GatedPanel } from "@/components/gated-panel";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Media campaign selection" };

export default async function BrandRegionalMediaSelectionPage() {
  await requireDashboardWorkspace("/app/brand/regional-media/selection");
  const live = isFeatureEnabled("regionalMediaLive");

  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-semibold">Bulk selection</h1>
      <p className="text-sm text-ink-muted">
        Draft multi-page campaign selections. Duplicates blocked; unavailable pages flagged.
      </p>
      {!live ? (
        <GatedPanel
          title="Selection drafts gated"
          description="Bulk selection scaffolding is ready in schema; mutations stay off until regionalMediaLive."
          badge="MVP-deferred"
        />
      ) : (
        <GatedPanel
          title="No selection drafts"
          description="Honest empty — create a draft after verified pages appear in the directory."
          badge="Empty"
        />
      )}
    </div>
  );
}
