import type { Metadata } from "next";
import { Badge, EmptyState, Stack } from "@growexa/ui";
import { GatedPanel } from "@/components/gated-panel";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Marketplace profile" };

export default async function CreatorMarketplaceProfilePage() {
  await requireDashboardWorkspace("/app/creator/profile");
  const live = isFeatureEnabled("marketplaceLive");

  return (
    <Stack className="gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Marketplace profile</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Niche, region, portfolio, and visibility controls. Private contact stays owner-only.
        </p>
      </div>

      {!live ? (
        <GatedPanel
          title="Creator marketplace not live"
          description="Profile editing stays gated until marketplaceLive. Read shell is honest empty — no fabricated reach metrics."
          badge="Not live — pending provider approval"
        />
      ) : (
        <EmptyState
          title="No profile yet"
          description="Create a draft profile when marketplace goes live. Directory opt-in requires published + directory visibility."
          action={<Badge variant="warning">Empty — not seeded</Badge>}
        />
      )}
    </Stack>
  );
}
