import type { Metadata } from "next";
import { Stack } from "@growexa/ui";
import { OverviewSection } from "@/components/gated-panel";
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
  const localWrites = isFeatureEnabled("localCatalogWrites");
  const toolsLive = isFeatureEnabled("creatorToolsLive");
  const campaignsLive = isFeatureEnabled("campaignsLive");
  const campaignsReads = isFeatureEnabled("campaignsReadsLive");
  const analyticsLive = isFeatureEnabled("analyticsLive");
  const nativeWorkflow = isFeatureEnabled("nativeWorkflowBuilderLive");

  return (
    <Stack className="gap-8">
      <PageHeader
        title="Creator overview"
        description="AI Studio, marketplace catalog, creator tools, and automation for your workspace. Commercial live modules stay clearly labeled."
      />

      <ModuleStatusStrip
        items={[
          { id: "studio", label: "AI Studio", available: studioLive },
          {
            id: "marketplace",
            label: "Marketplace",
            available: marketplaceLive || localWrites,
            statusLabel: marketplaceLive ? "Ready" : localWrites ? "Local writes" : NOT_LIVE,
            detail: marketplaceReads
              ? marketplaceLive
                ? undefined
                : "Reads + local catalog writes; commercial apply/settle gated"
              : undefined,
          },
          {
            id: "tools",
            label: "Creator tools",
            available: toolsLive,
            statusLabel: toolsLive ? "Ready" : NOT_LIVE,
          },
          {
            id: "campaigns",
            label: "Campaigns",
            available: campaignsLive || localWrites,
            statusLabel: campaignsLive ? "Ready" : localWrites ? "Local drafts" : NOT_LIVE,
            detail: campaignsReads ? "Reads unlocked; commercial publish gated" : undefined,
          },
          {
            id: "automation",
            label: "Automation",
            available: live || nativeWorkflow,
            statusLabel: nativeWorkflow ? "Simulation ready" : NOT_LIVE,
            detail: "Meta live send remains blocked until App Review",
          },
          { id: "analytics", label: "Analytics", available: analyticsLive },
        ]}
      />

      <OverviewSection title="Tools">
        <div className="divide-y divide-border border-y border-border">
          <EntryLink
            href="/app/creator/studio"
            title="AI Studio"
            description="Generation tools need an AI provider and credits when configured."
            locked={!studioLive}
          />
          <EntryLink
            href="/app/creator/profile"
            title="Marketplace profile"
            description={
              localWrites
                ? "Edit and persist your profile locally; commercial directory claims stay gated."
                : "Profile editing stays gated until catalog writes are enabled."
            }
            locked={!marketplaceReads && !localWrites}
          />
          <EntryLink
            href="/app/creator/services"
            title="Services"
            description="Draft INR service listings against your profile — no seeded rates."
            locked={!marketplaceReads && !localWrites}
          />
          <EntryLink
            href="/app/creator/media-kit"
            title="Media kit"
            description="Local preview from profile + source-labeled metrics."
            locked={!toolsLive}
          />
          <EntryLink
            href="/app/creator/tools/rate-calculator"
            title="Rate calculator"
            description="Transparent collab rate estimates from self-reported inputs."
            locked={!toolsLive}
          />
          <EntryLink
            href="/app/creator/tools/ig-health"
            title="IG health"
            description="Instagram health scaffolding — no invented follower metrics."
            locked={!toolsLive}
          />
          <EntryLink
            href="/app/creator/tools/invoices"
            title="Invoices"
            description="Creator invoice drafts — not platform Razorpay invoices."
            locked={!toolsLive}
          />
          <EntryLink
            href="/app/creator/tools/contracts"
            title="Contracts"
            description="Collaboration contract drafts — not e-sign."
            locked={!toolsLive}
          />
          <EntryLink
            href="/app/creator/tools/referrals"
            title="Referrals"
            description="Referral codes; reward settlement waits for billingLive."
            locked={!toolsLive}
          />
          <EntryLink
            href="/app/creator/collabs"
            title="Campaign applications"
            description="Local draft applications when catalog writes are on; commercial apply gated."
            locked={!marketplaceReads && !localWrites}
          />
          <EntryLink
            href="/app/creator/earnings"
            title="Earnings & wallet"
            description="Wallet account architecture; payouts gated until provider approval."
            locked={!marketplaceReads}
          />
          <EntryLink
            href="/app/creator/campaigns"
            title="Campaign invites"
            description="Invites stay gated for commercial live; list reads show honest empty."
            locked={!campaignsReads}
          />
          <EntryLink
            href="/app/automation/builder"
            title="Automation builder"
            description="Native visual workflows with simulation — Meta live send blocked."
            locked={!nativeWorkflow}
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
