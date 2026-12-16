import type { Metadata } from "next";
import { Badge, Button, EmptyState, Stack } from "@growexa/ui";
import { ErrorBanner, PageHeader } from "@/components/crm/page-header";
import { GatedPanel } from "@/components/gated-panel";
import { reviewCampaignApplicationAction } from "@/lib/campaigns/application-actions";
import { getCampaignGates } from "@/lib/campaigns";
import { fetchOrgCampaignApplications } from "@/lib/campaigns/repo";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Campaign applications" };

export default async function BrandCampaignApplicationsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const workspace = await requireDashboardWorkspace("/app/brand/campaigns/applications");
  const gates = getCampaignGates();
  const params = await searchParams;
  const error = typeof params.error === "string" ? params.error : null;
  const reviewed = params.reviewed === "1";
  const items = await fetchOrgCampaignApplications({
    organizationId: workspace.active.organizationId,
  });

  return (
    <Stack className="gap-6">
      <PageHeader
        title="Applications"
        description={
          gates.applicationsAllowed
            ? "Review, shortlist, accept, or reject. Rejection requires reason; acceptance is atomic."
            : "Application review stays unavailable until localCatalogWrites or campaign applications live."
        }
      />

      {!gates.applicationsAllowed ? (
        <GatedPanel
          title="Application review gated"
          description="Enable localCatalogWrites or GROWEXA_CAMPAIGN_APPLICATIONS_LIVE with campaignsLive."
          badge="Not live — pending provider approval"
        />
      ) : null}

      {reviewed ? (
        <p className="text-sm text-success" role="status">
          Application decision saved.
        </p>
      ) : null}
      <ErrorBanner code={error} />

      {items.length === 0 ? (
        <EmptyState
          title="No applications"
          description="Honest empty — no fabricated creator applications."
          action={
            <Badge variant="warning">{gates.applicationsAllowed ? "Empty" : "Gated"}</Badge>
          }
        />
      ) : (
        <ul className="divide-y divide-border border-y border-border">
          {items.map((app) => (
            <li key={app.id} className="grid gap-3 py-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <div className="font-medium">{app.campaignName ?? app.campaignId}</div>
                  <div className="text-sm text-ink-muted">
                    {app.status}
                    {app.pitch ? ` · ${app.pitch.slice(0, 120)}` : ""}
                    {app.proposedPriceMinor != null
                      ? ` · ₹${(app.proposedPriceMinor / 100).toFixed(0)}`
                      : ""}
                  </div>
                </div>
                <Badge variant="muted">{app.status}</Badge>
              </div>
              {gates.applicationsAllowed &&
              (app.status === "submitted" || app.status === "shortlisted") ? (
                <div className="flex flex-wrap gap-2">
                  {app.status === "submitted" ? (
                    <form action={reviewCampaignApplicationAction}>
                      <input type="hidden" name="applicationId" value={app.id} />
                      <input type="hidden" name="toStatus" value="shortlisted" />
                      <Button type="submit" size="sm" variant="secondary">
                        Shortlist
                      </Button>
                    </form>
                  ) : null}
                  <form action={reviewCampaignApplicationAction}>
                    <input type="hidden" name="applicationId" value={app.id} />
                    <input type="hidden" name="toStatus" value="accepted" />
                    <Button type="submit" size="sm">
                      Accept
                    </Button>
                  </form>
                  <form action={reviewCampaignApplicationAction} className="flex flex-wrap gap-2">
                    <input type="hidden" name="applicationId" value={app.id} />
                    <input type="hidden" name="toStatus" value="rejected" />
                    <input
                      name="reason"
                      required
                      maxLength={1000}
                      placeholder="Rejection reason"
                      className="rounded-md border border-border bg-bg-elevated px-2 py-1 text-sm"
                      aria-label="Rejection reason"
                    />
                    <Button type="submit" size="sm" variant="secondary">
                      Reject
                    </Button>
                  </form>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </Stack>
  );
}
