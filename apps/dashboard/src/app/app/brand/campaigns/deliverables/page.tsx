import type { Metadata } from "next";
import { Badge, EmptyState, Stack } from "@growexa/ui";
import { GatedPanel } from "@/components/gated-panel";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Campaign deliverables" };

export default async function BrandCampaignDeliverablesPage() {
  await requireDashboardWorkspace("/app/brand/campaigns/deliverables");
  const live = isFeatureEnabled("campaignsLive");

  return (
    <Stack className="gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Deliverables</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Assigned work, deadlines, versioned submissions, and approval / revision requests.
        </p>
      </div>
      {!live ? (
        <GatedPanel
          title="Deliverables gated"
          description="Also requires GROWEXA_CAMPAIGN_DELIVERABLES_LIVE for mutations."
          badge="MVP-deferred"
        />
      ) : null}
      <EmptyState
        title="No deliverables"
        description="Honest empty — overdue state computed only from real due dates."
        action={<Badge variant="warning">{live ? "Empty" : "Gated"}</Badge>}
      />
    </Stack>
  );
}
