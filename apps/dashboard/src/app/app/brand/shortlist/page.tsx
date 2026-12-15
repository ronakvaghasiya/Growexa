import type { Metadata } from "next";
import { Badge, EmptyState, Stack } from "@growexa/ui";
import { GatedPanel } from "@/components/gated-panel";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Creator shortlist" };

export default async function BrandShortlistPage() {
  await requireDashboardWorkspace("/app/brand/shortlist");
  const live = isFeatureEnabled("marketplaceLive");

  return (
    <Stack className="gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Shortlist</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Save and remove creators within this workspace. Unique per tenant; unavailable profiles handled safely.
        </p>
      </div>

      {!live ? (
        <GatedPanel
          title="Shortlist gated"
          description="Brand shortlist mutations stay off until marketplace activation. No cross-tenant lists."
          badge="Not live — pending provider approval"
        />
      ) : (
        <EmptyState
          title="Shortlist empty"
          description="Honest empty — add opted-in directory creators when marketplace is live."
          action={<Badge variant="warning">Empty</Badge>}
        />
      )}
    </Stack>
  );
}
