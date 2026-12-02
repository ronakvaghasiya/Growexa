import type { Metadata } from "next";
import { Badge, EmptyState, Stack } from "@growexa/ui";
import { GatedPanel } from "@/components/gated-panel";
import { getMarketplaceGates } from "@/lib/marketplace";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Collaborations" };

export default async function CreatorCollabsPage() {
  await requireDashboardWorkspace("/app/creator/collabs");
  const live = isFeatureEnabled("marketplaceLive");
  const gates = getMarketplaceGates();

  return (
    <Stack className="gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Campaign applications</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Apply to published campaigns when eligible. Duplicates blocked; gated until campaign backend goes live.
        </p>
      </div>

      {!live || !gates.applicationsAllowed ? (
        <GatedPanel
          title="Applications gated"
          description="Campaign application mutations require marketplaceLive + GROWEXA_MARKETPLACE_APPLICATIONS_LIVE and an accepting published campaign. No fabricated opportunities."
          badge="Campaign backend gated"
        />
      ) : (
        <EmptyState
          title="No applications"
          description="Honest empty — submit when a published campaign accepts creators."
          action={<Badge variant="warning">Empty</Badge>}
        />
      )}
    </Stack>
  );
}
