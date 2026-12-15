import type { Metadata } from "next";
import { Stack } from "@growexa/ui";
import { GatedPanel, OverviewSection } from "@/components/gated-panel";
import { ModuleStatusStrip } from "@/components/module-status";
import { EntryLink } from "@/components/overview-cards";
import { PageHeader } from "@/components/crm/page-header";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Creator overview" };

const NOT_LIVE = "Not live — pending provider approval";

export default async function CreatorOverviewPage() {
  await requireDashboardWorkspace("/app/creator");
  const live = isFeatureEnabled("creatorLive");
  const studioLive = isFeatureEnabled("aiStudioLive");
  const marketplaceLive = isFeatureEnabled("marketplaceLive");
  const marketplaceReads = isFeatureEnabled("marketplaceReadsLive");
  const campaignsLive = isFeatureEnabled("campaignsLive");
  const campaignsReads = isFeatureEnabled("campaignsReadsLive");
  const analyticsLive = isFeatureEnabled("analyticsLive");

  return (
    <Stack className="gap-8">
      <PageHeader
        title="Creator overview"
        description="AI Studio, marketplace, and automation for your workspace. Unavailable modules stay empty — no fabricated followers or earnings."
      />

      <ModuleStatusStrip
        items={[
          { id: "studio", label: "AI Studio", available: studioLive },
          {
            id: "marketplace",
            label: "Marketplace",
            available: marketplaceLive,
            statusLabel: marketplaceLive ? "Ready" : NOT_LIVE,
            detail: marketplaceReads ? "Reads unlocked; create/pay gated" : undefined,
          },
          {
            id: "campaigns",
            label: "Campaigns",
            available: campaignsLive,
            statusLabel: campaignsLive ? "Ready" : NOT_LIVE,
            detail: campaignsReads ? "Reads unlocked; create/invite gated" : undefined,
          },
          {
            id: "automation",
            label: "Automation",
            available: live,
            statusLabel: live ? "Ready" : NOT_LIVE,
          },
          { id: "analytics", label: "Analytics", available: analyticsLive },
        ]}
      />

      {!marketplaceLive ? (
        <GatedPanel
          title="Marketplace not live yet"
          description="Profile publish, services, media kit, collaborations, and payouts stay gated. Read shells show honest empties when reads are unlocked — no fabricated followers or earnings."
          badge={NOT_LIVE}
        />
      ) : null}

      <OverviewSection title="Tools">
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
            description="Profile editing stays gated until marketplace is live; reads show honest empty."
            locked={!marketplaceReads}
          />
          <EntryLink
            href="/app/creator/services"
            title="Services"
            description="Listings create gated; no seeded rates."
            locked={!marketplaceReads}
          />
          <EntryLink
            href="/app/creator/media-kit"
            title="Media kit"
            description="Share links gated; metrics are source-labeled when live."
            locked={!marketplaceReads}
          />
          <EntryLink
            href="/app/creator/collabs"
            title="Campaign applications"
            description="Applications open when marketplace and campaigns are live."
            locked={!marketplaceReads}
          />
          <EntryLink
            href="/app/creator/earnings"
            title="Earnings"
            description="Empty ledger until settlement — no invented balances."
            locked={!marketplaceReads}
          />
          <EntryLink
            href="/app/creator/campaigns"
            title="Campaign invites"
            description="Invites stay gated until campaigns are live; list reads show honest empty."
            locked={!campaignsReads}
          />
          <EntryLink
            href="/app/creator/automation"
            title="Automation"
            description="Instagram and WhatsApp automation stay Not live — pending provider approval."
            locked={!live}
          />
          <EntryLink
            href="/app/creator/analytics"
            title="Analytics"
            description="Verified automation rollups; Meta insights stay unavailable without credentials."
            locked={!analyticsLive}
          />
        </div>
      </OverviewSection>
    </Stack>
  );
}
