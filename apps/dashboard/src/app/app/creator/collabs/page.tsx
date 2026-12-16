import type { Metadata } from "next";
import { Badge, EmptyState, Stack } from "@growexa/ui";
import { getMarketplaceGates } from "@/lib/marketplace";
import { fetchOwnerApplications } from "@/lib/marketplace/repo";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Collaborations" };

export default async function CreatorCollabsPage() {
  const workspace = await requireDashboardWorkspace("/app/creator/collabs");
  const gates = getMarketplaceGates();
  const applications = gates.applicationsAllowed
    ? await fetchOwnerApplications(workspace.active.organizationId)
    : [];

  return (
    <Stack className="gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Campaign applications</h1>
        <p className="mt-1 text-sm text-ink-muted">
          {gates.marketplaceLiveFlag
            ? "Apply to published campaigns when eligible. Duplicates are blocked."
            : "Local draft applications when catalog writes are on. Commercial marketplace apply stays gated until marketplaceLive + applications approval."}
        </p>
      </div>

      {!gates.applicationsAllowed ? (
        <EmptyState
          title="Applications unavailable"
          description="Enable localCatalogWrites or commercial marketplace applications to manage applications."
          action={<Badge variant="warning">Gated</Badge>}
        />
      ) : applications.length === 0 ? (
        <EmptyState
          title="No applications"
          description="Honest empty — submit when a campaign accepts creators. No fabricated opportunities."
          action={<Badge variant="warning">Empty</Badge>}
        />
      ) : (
        <ul className="divide-y divide-border border-y border-border">
          {applications.map((app) => (
            <li key={app.id} className="py-3 text-sm">
              <p className="font-medium">Campaign {app.campaignId.slice(0, 8)}…</p>
              <p className="text-ink-muted">
                {app.status}
                {app.proposedPriceMinor != null
                  ? ` · ₹${(app.proposedPriceMinor / 100).toLocaleString("en-IN")}`
                  : ""}
                {!gates.marketplaceLiveFlag ? " · local draft path" : ""}
              </p>
            </li>
          ))}
        </ul>
      )}
    </Stack>
  );
}
