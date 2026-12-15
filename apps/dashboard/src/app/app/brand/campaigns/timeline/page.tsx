import type { Metadata } from "next";
import { Badge, EmptyState, Stack } from "@growexa/ui";
import { GatedPanel } from "@/components/gated-panel";
import { sortTimelineEvents } from "@/lib/campaigns";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Campaign timeline" };

export default async function BrandCampaignTimelinePage() {
  await requireDashboardWorkspace("/app/brand/campaigns/timeline");
  const live = isFeatureEnabled("campaignsLive");
  const events = sortTimelineEvents([], "Asia/Kolkata");

  return (
    <Stack className="gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Timeline</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Milestones, deadlines, and status history — chronological, timezone-aware, tenant-scoped.
        </p>
      </div>
      {!live ? (
        <GatedPanel
          title="Timeline gated"
          description="Event schema ships; live feed stays empty until campaign activation."
          badge="Not live — pending provider approval"
        />
      ) : null}
      <EmptyState
        title={events.length === 0 ? "No timeline events" : "Events"}
        description="Honest empty — no invented milestones."
        action={<Badge variant="warning">{live ? "Empty" : "Gated"}</Badge>}
      />
    </Stack>
  );
}
