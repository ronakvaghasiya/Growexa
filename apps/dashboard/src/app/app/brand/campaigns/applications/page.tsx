import type { Metadata } from "next";
import { Badge, EmptyState, Stack } from "@growexa/ui";
import { GatedPanel } from "@/components/gated-panel";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Campaign applications" };

export default async function BrandCampaignApplicationsPage() {
  await requireDashboardWorkspace("/app/brand/campaigns/applications");
  const live = isFeatureEnabled("campaignsLive");

  return (
    <Stack className="gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Applications</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Review, shortlist, accept, or reject. Rejection requires reason; acceptance is atomic.
        </p>
      </div>
      {!live ? (
        <GatedPanel
          title="Application review gated"
          description="Application review stays unavailable until campaign activation is approved."
          badge="Not live — pending provider approval"
        />
      ) : null}
      <EmptyState
        title="No applications"
        description="Honest empty — no fabricated creator applications."
        action={<Badge variant="warning">{live ? "Empty" : "Gated"}</Badge>}
      />
    </Stack>
  );
}
