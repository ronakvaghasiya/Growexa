import type { Metadata } from "next";
import { Stack } from "@growexa/ui";
import { GatedPanel, OverviewSection } from "@/components/gated-panel";
import { EntryLink } from "@/components/overview-cards";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Creator overview" };

export default async function CreatorOverviewPage() {
  await requireDashboardWorkspace("/app/creator");
  const live = isFeatureEnabled("creatorLive");
  const studioLive = isFeatureEnabled("aiStudioLive");
  const marketplaceLive = isFeatureEnabled("marketplaceLive");

  return (
    <Stack className="gap-8">
      <div>
        <h1 className="font-display text-2xl font-semibold">Creator overview</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Marketplace and Meta automation stay gated. AI Studio is available when keys and credits
          are configured — no fabricated follower metrics or GMV.
        </p>
      </div>

      {!studioLive ? (
        <GatedPanel
          title="Creator workspace unavailable"
          description="Creator marketplace surfaces stay gated until marketplace features are enabled."
        />
      ) : null}

      <OverviewSection title="Entry points">
        <div className="divide-y divide-border border-y border-border">
          <EntryLink
            href="/app/creator/studio"
            title="AI Studio"
            description="Generation tools stay unavailable until an AI provider and credits are configured."
            locked={!studioLive}
          />
          <EntryLink
            href="/app/creator/profile"
            title="Marketplace profile"
            description="Profile editing is unavailable until marketplace is enabled."
            locked={!marketplaceLive}
          />
          <EntryLink
            href="/app/creator/services"
            title="Services"
            description="Listings gated; no seeded rates."
            locked={!marketplaceLive}
          />
          <EntryLink
            href="/app/creator/media-kit"
            title="Media kit"
            description="Share links gated; metrics source-labeled when live."
            locked={!marketplaceLive}
          />
          <EntryLink
            href="/app/creator/collabs"
            title="Campaign applications"
            description="Gated until campaign backend + marketplace flags."
            locked={!marketplaceLive}
          />
          <EntryLink
            href="/app/creator/earnings"
            title="Earnings"
            description="Empty ledger until settlement provider — no invented balances."
            locked={!marketplaceLive}
          />
          <EntryLink
            href="/app/creator/automation"
            title="Automation"
            description="Instagram and WhatsApp automation stay gated until provider approval."
            locked={!live}
          />
          <EntryLink
            href="/app/creator/analytics"
            title="Analytics"
            description="Verified automation rollups; Meta insights stay gated."
            locked={!isFeatureEnabled("analyticsLive")}
          />
        </div>
      </OverviewSection>
    </Stack>
  );
}
