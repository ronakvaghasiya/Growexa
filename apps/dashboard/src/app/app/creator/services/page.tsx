import type { Metadata } from "next";
import { Badge, EmptyState, Stack } from "@growexa/ui";
import { GatedPanel } from "@/components/gated-panel";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Creator services" };

export default async function CreatorServicesPage() {
  await requireDashboardWorkspace("/app/creator/services");
  const live = isFeatureEnabled("marketplaceLive");

  return (
    <Stack className="gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Service listings</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Deliverables, INR minor-unit pricing, and draft/publish status. No seeded rates.
        </p>
      </div>

      {!live ? (
        <GatedPanel
          title="Service listings gated"
          description="Publish flows stay off until marketplace activation. Schema validates positive INR minor units and owner-only edits."
          badge="Not live — pending provider approval"
        />
      ) : (
        <EmptyState
          title="No services"
          description="Honest empty — create a draft listing when you are ready. Nothing is pre-populated."
          action={<Badge variant="warning">Empty</Badge>}
        />
      )}
    </Stack>
  );
}
