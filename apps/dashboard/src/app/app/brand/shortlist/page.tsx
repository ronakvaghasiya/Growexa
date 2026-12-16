import type { Metadata } from "next";
import { Badge, EmptyState, Stack } from "@growexa/ui";
import { ShortlistClient } from "@/components/marketplace/shortlist-client";
import { getMarketplaceGates } from "@/lib/marketplace";
import { fetchDirectoryProfiles, fetchOrgShortlist } from "@/lib/marketplace/repo";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Creator shortlist" };

export default async function BrandShortlistPage() {
  const workspace = await requireDashboardWorkspace("/app/brand/shortlist");
  const gates = getMarketplaceGates();
  const items = await fetchOrgShortlist(workspace.active.organizationId);
  const directory = gates.directoryReadAllowed
    ? await fetchDirectoryProfiles({ page: 1, pageSize: 50, sort: "name_asc" })
    : { items: [], page: 1, pageSize: 50, total: 0, emptyReason: "gated" as const };
  const directoryItems = "error" in directory ? [] : directory.items;

  return (
    <Stack className="gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Shortlist</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Save and remove creators within this workspace. Unique per tenant; no invented cards.
        </p>
      </div>

      {gates.shortlistAllowed ? (
        <ShortlistClient
          shortlistAllowed
          commercialLive={gates.marketplaceLiveFlag}
          existingIds={items.map((i) => i.creatorProfileId)}
          directory={directoryItems.map((p) => ({
            id: p.id,
            displayName: p.displayName,
            niche: p.niche,
            region: p.region,
          }))}
        />
      ) : (
        <EmptyState
          title="Shortlist writes unavailable"
          description="Enable localCatalogWrites or marketplaceLive to manage shortlists."
          action={<Badge variant="warning">Gated</Badge>}
        />
      )}

      {items.length === 0 ? (
        <EmptyState
          title="Shortlist empty"
          description="Honest empty — add opted-in directory creators when available."
          action={<Badge variant="warning">Empty</Badge>}
        />
      ) : (
        <ul className="divide-y divide-border border-y border-border">
          {items.map((row) => {
            const match = directoryItems.find((p) => p.id === row.creatorProfileId);
            return (
              <li key={row.id} className="py-3 text-sm">
                <p className="font-medium">{match?.displayName ?? row.creatorProfileId}</p>
                <p className="text-ink-muted">
                  {match ? `${match.niche ?? "—"} · ${match.region ?? "—"}` : "Profile unavailable in directory"}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </Stack>
  );
}
