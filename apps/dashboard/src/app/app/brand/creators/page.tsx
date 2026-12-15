import type { Metadata } from "next";
import { Badge, EmptyState, Stack } from "@growexa/ui";
import { GatedPanel } from "@/components/gated-panel";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { fetchDirectoryProfiles } from "@/lib/marketplace/repo";
import type { DiscoverySort } from "@/lib/marketplace/types";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Discover creators" };

const NOT_LIVE = "Not live — pending provider approval";

export default async function BrandCreatorsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireDashboardWorkspace("/app/brand/creators");
  const params = await searchParams;
  const live = isFeatureEnabled("marketplaceLive");
  const reads = isFeatureEnabled("marketplaceReadsLive");
  const localWrites = isFeatureEnabled("localCatalogWrites");

  const discovery = reads
    ? await fetchDirectoryProfiles({
        categoryId: typeof params.categoryId === "string" ? params.categoryId : undefined,
        region: typeof params.region === "string" ? params.region : undefined,
        language: typeof params.language === "string" ? params.language : undefined,
        platform: typeof params.platform === "string" ? params.platform : undefined,
        q: typeof params.q === "string" ? params.q : undefined,
        sort: (typeof params.sort === "string" ? params.sort : "name_asc") as DiscoverySort,
        page: typeof params.page === "string" ? Number(params.page) : 1,
      })
    : { items: [], page: 1, pageSize: 20, total: 0, emptyReason: "gated" as const };

  const page = "error" in discovery ? null : discovery;

  return (
    <Stack className="gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Discover creators</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Schema-backed directory of opted-in published profiles. Filters/sort/pagination are
          server-validated; no scraped or invented reach.
        </p>
      </div>

      {!live ? (
        <GatedPanel
          title="Creator marketplace not commercially live"
          description={
            localWrites
              ? "Apply / settle stay gated. Directory reads + local catalog writes are enabled for local/dev — not a production marketplace claim."
              : "Apply / shortlist mutations stay gated. Read shell shows honest empty until marketplaceLive."
          }
          badge={NOT_LIVE}
        />
      ) : null}

      <form className="flex flex-wrap gap-2" method="get">
        <input
          name="q"
          defaultValue={typeof params.q === "string" ? params.q : ""}
          placeholder="Search"
          aria-label="Search creators"
          className="rounded-md border border-border bg-transparent px-3 py-2 text-sm"
          disabled={!reads}
        />
        <input
          name="region"
          defaultValue={typeof params.region === "string" ? params.region : ""}
          placeholder="Region"
          aria-label="Filter region"
          className="rounded-md border border-border bg-transparent px-3 py-2 text-sm"
          disabled={!reads}
        />
        <input
          name="platform"
          defaultValue={typeof params.platform === "string" ? params.platform : ""}
          placeholder="Platform"
          aria-label="Filter platform"
          className="rounded-md border border-border bg-transparent px-3 py-2 text-sm"
          disabled={!reads}
        />
        <select
          name="sort"
          defaultValue={typeof params.sort === "string" ? params.sort : "name_asc"}
          aria-label="Sort creators"
          className="rounded-md border border-border bg-transparent px-3 py-2 text-sm"
          disabled={!reads}
        >
          <option value="name_asc">Name</option>
          <option value="updated_desc">Recently updated</option>
          <option value="published_desc">Recently published</option>
          <option value="id">Stable id</option>
        </select>
        <button
          type="submit"
          disabled={!reads}
          className="rounded-md bg-brand px-3 py-2 text-sm text-[#F7F6F2] disabled:opacity-50"
        >
          Filter
        </button>
      </form>

      {page && page.items.length > 0 ? (
        <ul className="divide-y divide-border border-y border-border">
          {page.items.map((p) => (
            <li key={p.id} className="flex flex-wrap items-baseline justify-between gap-2 py-3">
              <div>
                <div className="font-medium">{p.displayName}</div>
                <div className="text-sm text-ink-muted">
                  {[p.headline, p.niche, p.region].filter(Boolean).join(" · ") || "No headline"}
                </div>
                <div className="mt-1 flex flex-wrap gap-1">
                  {p.platforms.map((pl) => (
                    <Badge key={pl} variant="muted">
                      {pl}
                    </Badge>
                  ))}
                </div>
              </div>
              <Badge variant="warning">{live ? "Directory" : NOT_LIVE}</Badge>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title={page?.emptyReason === "gated" ? "Directory gated" : "No published creators"}
          description={
            page?.emptyReason === "gated"
              ? "Directory stays unavailable until marketplace reads are enabled."
              : "Honest empty — only approved, opted-in profiles will appear. Zero results ≠ fabricated inventory."
          }
          action={<Badge variant="warning">{live ? "Empty" : NOT_LIVE}</Badge>}
        />
      )}

      {page && page.total > page.pageSize ? (
        <p className="text-sm text-ink-muted">
          Page {page.page} · {page.total} total
        </p>
      ) : null}
    </Stack>
  );
}
