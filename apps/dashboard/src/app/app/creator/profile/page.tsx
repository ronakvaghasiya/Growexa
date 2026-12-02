import type { Metadata } from "next";
import { Badge, EmptyState, Stack } from "@growexa/ui";
import { GatedPanel } from "@/components/gated-panel";
import { getMarketplaceGates } from "@/lib/marketplace";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Marketplace profile" };

export default async function CreatorMarketplaceProfilePage() {
  await requireDashboardWorkspace("/app/creator/profile");
  const live = isFeatureEnabled("marketplaceLive");
  const gates = getMarketplaceGates();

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
          title="Creator marketplace deferred"
          description="Profile editor scaffolding is ready in schema; live edits stay off until marketplaceLive + founder approval. No fabricated reach metrics."
          badge="MVP-deferred"
        />
      ) : (
        <EmptyState
          title="No profile yet"
          description="Create a draft profile when marketplace goes live. Directory opt-in requires published + directory visibility."
          action={<Badge variant="warning">Empty — not seeded</Badge>}
        />
      )}

      <ul className="space-y-1 text-sm text-ink-muted">
        {gates.reasons.map((reason) => (
          <li key={reason}>· {reason}</li>
        ))}
      </ul>
    </Stack>
  );
}
