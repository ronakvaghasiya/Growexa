import type { Metadata } from "next";
import { Badge, EmptyState, Stack } from "@growexa/ui";
import { GatedPanel } from "@/components/gated-panel";
import { getCampaignGates } from "@/lib/campaigns";
import { fetchOrgCampaignTimeline } from "@/lib/campaigns/repo";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Campaign timeline" };

export default async function BrandCampaignTimelinePage() {
  const workspace = await requireDashboardWorkspace("/app/brand/campaigns/timeline");
  const gates = getCampaignGates();
  const events = await fetchOrgCampaignTimeline({
    organizationId: workspace.active.organizationId,
  });

  return (
    <Stack className="gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Timeline</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Milestones, deadlines, and status history — chronological, timezone-aware, tenant-scoped.
        </p>
      </div>
      {!gates.listReadAllowed && !gates.managementAllowed ? (
        <GatedPanel
          title="Timeline gated"
          description="Event schema ships; enable campaign reads or localCatalogWrites to load tenant events."
          badge="Not live — pending provider approval"
        />
      ) : null}
      {events.length === 0 ? (
        <EmptyState
          title="No timeline events"
          description="Honest empty — no invented milestones."
          action={
            <Badge variant="warning">
              {gates.listReadAllowed || gates.managementAllowed ? "Empty" : "Gated"}
            </Badge>
          }
        />
      ) : (
        <ol className="divide-y divide-border border-y border-border">
          {events.map((e) => (
            <li key={e.id} className="py-3">
              <div className="font-medium">{e.title}</div>
              <div className="text-sm text-ink-muted">
                {e.eventType} · {new Date(e.occurredAt).toLocaleString()} ({e.timezone})
              </div>
            </li>
          ))}
        </ol>
      )}
    </Stack>
  );
}
