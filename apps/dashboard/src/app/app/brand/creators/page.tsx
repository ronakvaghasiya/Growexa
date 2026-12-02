import type { Metadata } from "next";
import { Badge, EmptyState, Stack } from "@growexa/ui";
import { GatedPanel } from "@/components/gated-panel";
import { discoverCreators, getMarketplaceGates } from "@/lib/marketplace";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Discover creators" };

export default async function BrandCreatorsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireDashboardWorkspace("/app/brand/creators");
  const params = await searchParams;
  const live = isFeatureEnabled("marketplaceLive");
  const gates = getMarketplaceGates();

  const pageResult = discoverCreators({
    filters: {
      categoryId: typeof params.categoryId === "string" ? params.categoryId : undefined,
      region: typeof params.region === "string" ? params.region : undefined,
      language: typeof params.language === "string" ? params.language : undefined,
      platform: typeof params.platform === "string" ? params.platform : undefined,
      q: typeof params.q === "string" ? params.q : undefined,
      page: typeof params.page === "string" ? Number(params.page) : 1,
    },
    profiles: [],
  });

  const discovery = "error" in pageResult ? null : pageResult;

  return (
    <Stack className="gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Discover creators</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Paginated directory of opted-in published profiles. Filters are server-validated; no scraped or invented reach.
        </p>
      </div>

      {!live ? (
        <GatedPanel
          title="Creator discovery gated"
          description="Marketplace discovery is MVP-deferred. Schema + filter validation ship; live directory stays empty until marketplaceLive."
          badge="MVP-deferred"
        />
      ) : null}

      <form className="flex flex-wrap gap-2" method="get">
        <input
          name="q"
          defaultValue={typeof params.q === "string" ? params.q : ""}
          placeholder="Search"
          aria-label="Search creators"
          className="rounded-md border border-border bg-transparent px-3 py-2 text-sm"
          disabled={!live}
        />
        <input
          name="region"
          defaultValue={typeof params.region === "string" ? params.region : ""}
          placeholder="Region"
          aria-label="Filter region"
          className="rounded-md border border-border bg-transparent px-3 py-2 text-sm"
          disabled={!live}
        />
        <input
          name="platform"
          defaultValue={typeof params.platform === "string" ? params.platform : ""}
          placeholder="Platform"
          aria-label="Filter platform"
          className="rounded-md border border-border bg-transparent px-3 py-2 text-sm"
          disabled={!live}
        />
        <button
          type="submit"
          disabled={!live}
          className="rounded-md bg-brand px-3 py-2 text-sm text-[#F7F6F2] disabled:opacity-50"
        >
          Filter
        </button>
      </form>

      <EmptyState
        title={discovery?.emptyReason === "gated" ? "Directory gated" : "No published creators"}
        description={
          discovery?.emptyReason === "gated"
            ? "Enable marketplaceLive after approvals to query opted-in profiles."
            : "Honest empty — only approved, opted-in profiles will appear. Zero results ≠ fabricated inventory."
        }
        action={<Badge variant="warning">{live ? "Empty" : "Gated"}</Badge>}
      />

      <ul className="space-y-1 text-sm text-ink-muted">
        {gates.reasons.map((reason) => (
          <li key={reason}>· {reason}</li>
        ))}
      </ul>
    </Stack>
  );
}
