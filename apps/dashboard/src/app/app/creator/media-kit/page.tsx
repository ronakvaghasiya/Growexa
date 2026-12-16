import type { Metadata } from "next";
import { Badge, EmptyState, Stack } from "@growexa/ui";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { buildMediaKit } from "@/lib/marketplace/media-kit";
import { getMarketplaceGates } from "@/lib/marketplace";
import { fetchOwnerMetrics, fetchOwnerProfile } from "@/lib/marketplace/repo";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Media kit" };

export default async function CreatorMediaKitPage() {
  const workspace = await requireDashboardWorkspace("/app/creator/media-kit");
  const toolsLive = isFeatureEnabled("creatorToolsLive");
  const gates = getMarketplaceGates();
  const profile = await fetchOwnerProfile(workspace.active.organizationId);
  const metrics = profile ? await fetchOwnerMetrics(profile.id) : [];

  const kit =
    profile && toolsLive
      ? buildMediaKit({
          profile,
          metrics,
          includeSelfReported: true,
        })
      : null;

  return (
    <Stack className="gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Media kit</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Preview from your saved profile + source-labeled metrics. Public share links stay off
          until marketplace commercial activation.
        </p>
      </div>

      {!toolsLive ? (
        <EmptyState
          title="Creator tools unavailable"
          description="Enable creatorToolsLive to preview media kits."
          action={<Badge variant="warning">Unavailable</Badge>}
        />
      ) : !profile ? (
        <EmptyState
          title="No profile yet"
          description="Save a marketplace profile first, then return here for a kit preview."
          action={<Badge variant="warning">Empty</Badge>}
        />
      ) : kit ? (
        <div className="space-y-4 border-y border-border py-6">
          <div className="flex flex-wrap gap-2">
            <Badge variant={gates.marketplaceLiveFlag ? "success" : "warning"}>
              {gates.marketplaceLiveFlag ? "Share links eligible" : "Local preview only"}
            </Badge>
          </div>
          <h2 className="font-display text-xl font-semibold">{kit.profile.displayName}</h2>
          {kit.profile.headline ? (
            <p className="text-sm text-ink-muted">{kit.profile.headline}</p>
          ) : null}
          {kit.profile.bio ? <p className="text-sm whitespace-pre-wrap">{kit.profile.bio}</p> : null}
          <dl className="grid gap-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-ink-muted">Niche</dt>
              <dd>{kit.profile.niche ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-ink-muted">Region</dt>
              <dd>{kit.profile.region ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-ink-muted">Platforms</dt>
              <dd>{kit.profile.platforms.join(", ") || "—"}</dd>
            </div>
            <div>
              <dt className="text-ink-muted">Generated</dt>
              <dd>{new Date(kit.generatedAt).toLocaleString("en-IN")}</dd>
            </div>
          </dl>
          <div>
            <h3 className="text-sm font-medium">Metrics</h3>
            {kit.metrics.length === 0 ? (
              <p className="mt-1 text-sm text-ink-muted">
                No metrics yet — null means unknown, not zero. Add self-reported metrics when ready;
                they stay labeled.
              </p>
            ) : (
              <ul className="mt-2 divide-y divide-border border-y border-border">
                {kit.metrics.map((m) => (
                  <li key={`${m.platform}-${m.metricKey}`} className="flex justify-between py-2 text-sm">
                    <span>
                      {m.platform} · {m.metricKey}
                      <span className="ml-2 text-ink-muted">({m.sourceLabel})</span>
                    </span>
                    <span>{m.metricValue == null ? "—" : m.metricValue.toLocaleString("en-IN")}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : null}
    </Stack>
  );
}
