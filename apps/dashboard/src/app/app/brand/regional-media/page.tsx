import type { Metadata } from "next";
import { Badge, EmptyState, Stack } from "@growexa/ui";
import { GatedPanel } from "@/components/gated-panel";
import { discoverMediaPages, getRegionalMediaGates, listCityRegions } from "@/lib/regional-media";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Regional media directory" };

export default async function BrandRegionalMediaPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireDashboardWorkspace("/app/brand/regional-media");
  const params = await searchParams;
  const live = isFeatureEnabled("regionalMediaLive");
  const gates = getRegionalMediaGates();
  const cities = listCityRegions();

  const regionParam = params.regionId;
  const regionId = typeof regionParam === "string" ? regionParam : undefined;

  const pageResult = discoverMediaPages({
    filters: {
      category: typeof params.category === "string" ? params.category : undefined,
      regionId,
      platform: typeof params.platform === "string" ? params.platform : undefined,
      q: typeof params.q === "string" ? params.q : undefined,
      page: typeof params.page === "string" ? Number(params.page) : 1,
    },
    pages: [],
  });

  const discovery = "error" in pageResult ? null : pageResult;

  return (
    <Stack className="gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Regional media</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Gujarat city/region directory of ownership-verified pages. Filters are server-validated; no
          scraped or invented reach.
        </p>
      </div>

      {!live ? (
        <GatedPanel
          title="Regional media directory gated"
          description="Schema + Gujarat taxonomy + filter validation ship; live directory stays empty until regionalMediaLive."
          badge="MVP-deferred"
        />
      ) : null}

      <form className="flex flex-wrap gap-2" method="get">
        <input
          name="q"
          defaultValue={typeof params.q === "string" ? params.q : ""}
          placeholder="Search"
          aria-label="Search media pages"
          className="rounded-md border border-border bg-transparent px-3 py-2 text-sm"
          disabled={!live}
        />
        <select
          name="regionId"
          defaultValue={regionId ?? ""}
          aria-label="Filter region"
          className="rounded-md border border-border bg-transparent px-3 py-2 text-sm"
          disabled={!live}
        >
          <option value="">All Gujarat cities</option>
          {cities.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          name="category"
          defaultValue={typeof params.category === "string" ? params.category : ""}
          aria-label="Filter category"
          className="rounded-md border border-border bg-transparent px-3 py-2 text-sm"
          disabled={!live}
        >
          <option value="">All categories</option>
          <option value="news">News</option>
          <option value="city">City</option>
          <option value="meme">Meme</option>
          <option value="event">Event</option>
          <option value="entertainment">Entertainment</option>
          <option value="other">Other</option>
        </select>
        <button
          type="submit"
          disabled={!live}
          className="rounded-md bg-brand px-3 py-2 text-sm text-[#F7F6F2] disabled:opacity-50"
        >
          Filter
        </button>
      </form>

      <EmptyState
        title={discovery?.emptyReason === "gated" ? "Directory gated" : "No published pages"}
        description={
          discovery?.emptyReason === "gated"
            ? "Enable regionalMediaLive after approvals to query verified pages."
            : "Honest empty — only ownership-verified, opted-in pages will appear. Zero results ≠ fabricated inventory."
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
