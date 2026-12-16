import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Button, Input, Stack } from "@growexa/ui";
import { ErrorBanner, PageHeader } from "@/components/crm/page-header";
import { GatedPanel } from "@/components/gated-panel";
import { createCampaignDraftAction } from "@/lib/campaigns/actions";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "New campaign" };

export default async function BrandCampaignWizardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireDashboardWorkspace("/app/brand/campaigns/new");
  const live = isFeatureEnabled("campaignsLive");
  const localWrites = isFeatureEnabled("localCatalogWrites");
  const canDraft = live || localWrites;
  const params = await searchParams;
  const error = typeof params.error === "string" ? params.error : null;

  return (
    <Stack className="gap-6">
      <PageHeader
        title="Create campaign"
        description={
          live
            ? "Server-validated draft. Publish stays blocked until required fields + commercial approval."
            : "Local draft only (localCatalogWrites). Invite/publish/settle stay gated until campaignsLive."
        }
        actions={
          <Link href="/app/brand/campaigns" className="text-sm text-teal underline-offset-2 hover:underline">
            Back to campaigns
          </Link>
        }
      />

      {!canDraft ? (
        <GatedPanel
          title="Wizard gated"
          description="Draft mutations stay off until campaignsLive or localCatalogWrites."
          badge="Not live — pending provider approval"
        />
      ) : (
        <>
          {!live ? (
            <Badge variant="warning">Local draft path — not commercially live</Badge>
          ) : null}
          <ErrorBanner code={error} />
          <form action={createCampaignDraftAction} className="grid max-w-xl gap-3">
            <label className="grid gap-1 text-sm">
              <span className="font-medium">Campaign name</span>
              <Input name="name" required maxLength={160} placeholder="Summer collab draft" />
            </label>
            <label className="grid gap-1 text-sm">
              <span className="font-medium">Objective</span>
              <textarea
                name="objective"
                rows={3}
                maxLength={2000}
                className="w-full rounded-md border border-border bg-bg-elevated px-3 py-2 text-sm"
                placeholder="Awareness in Tier-2 cities"
              />
            </label>
            <label className="grid gap-1 text-sm">
              <span className="font-medium">Audience summary</span>
              <textarea
                name="audienceSummary"
                rows={2}
                maxLength={2000}
                className="w-full rounded-md border border-border bg-bg-elevated px-3 py-2 text-sm"
                placeholder="Creators 10k–100k IG, Gujarati + Hindi"
              />
            </label>
            <label className="grid gap-1 text-sm">
              <span className="font-medium">Channels (comma-separated)</span>
              <Input
                name="channels"
                defaultValue="instagram"
                placeholder="instagram,youtube,whatsapp,regional_media,other"
              />
            </label>
            <label className="grid gap-1 text-sm">
              <span className="font-medium">Budget (INR, optional)</span>
              <Input name="budgetInr" type="number" min={0} step="1" placeholder="50000" />
            </label>
            <label className="grid gap-1 text-sm">
              <span className="font-medium">Timezone</span>
              <Input name="timezone" defaultValue="Asia/Kolkata" maxLength={64} />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-sm">
                <span className="font-medium">Starts at (optional ISO)</span>
                <Input name="startsAt" type="datetime-local" />
              </label>
              <label className="grid gap-1 text-sm">
                <span className="font-medium">Ends at (optional ISO)</span>
                <Input name="endsAt" type="datetime-local" />
              </label>
            </div>
            <div>
              <Button type="submit" size="sm">
                Save draft
              </Button>
            </div>
          </form>
        </>
      )}
    </Stack>
  );
}
