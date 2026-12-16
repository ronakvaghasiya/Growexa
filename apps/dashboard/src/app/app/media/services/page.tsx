import type { Metadata } from "next";
import { Badge, Button, EmptyState, Input, Stack } from "@growexa/ui";
import { ErrorBanner, PageHeader } from "@/components/crm/page-header";
import { GatedPanel } from "@/components/gated-panel";
import { getRegionalMediaGates } from "@/lib/regional-media";
import { createMediaServiceDraftAction } from "@/lib/regional-media/service-actions";
import { fetchOrgMediaPages, fetchOrgMediaServices } from "@/lib/regional-media/repo";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Media services & pricing" };

export default async function MediaServicesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const workspace = await requireDashboardWorkspace("/app/media/services");
  const gates = getRegionalMediaGates();
  const params = await searchParams;
  const error = typeof params.error === "string" ? params.error : null;
  const saved = params.saved === "1";
  const pages = await fetchOrgMediaPages(workspace.active.organizationId);
  const services = await fetchOrgMediaServices(workspace.active.organizationId);

  return (
    <Stack className="gap-6">
      <PageHeader
        title="Services & pricing"
        description="INR minor-unit offers with versioning. Publish requires ownership verification and published page status."
      />

      {!gates.registrationAllowed ? (
        <GatedPanel
          title="Services gated"
          description="Enable localCatalogWrites or regionalMediaLive to manage draft offers."
          badge="Not live — pending provider approval"
        />
      ) : (
        <>
          {!gates.regionalMediaLiveFlag ? (
            <Badge variant="warning">Local draft path — publish stays gated</Badge>
          ) : null}
          {saved ? (
            <p className="text-sm text-success" role="status">
              Service draft saved.
            </p>
          ) : null}
          <ErrorBanner code={error} />

          {pages.length === 0 ? (
            <EmptyState
              title="Register a media page first"
              description="Create a draft page under Media pages, then add service offers here."
              action={<Badge variant="warning">No pages</Badge>}
            />
          ) : (
            <form action={createMediaServiceDraftAction} className="grid max-w-xl gap-3">
              <label className="grid gap-1 text-sm">
                <span className="font-medium">Page</span>
                <select
                  name="pageId"
                  required
                  className="rounded-md border border-border bg-bg-elevated px-3 py-2 text-sm"
                  defaultValue={pages[0]?.id}
                >
                  {pages.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.displayName} (@{p.handle}) · {p.status}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1 text-sm">
                <span className="font-medium">Title</span>
                <Input name="title" required maxLength={160} placeholder="Story pack" />
              </label>
              <label className="grid gap-1 text-sm">
                <span className="font-medium">Price (INR)</span>
                <Input name="priceInr" type="number" min={1} step="1" required placeholder="5000" />
              </label>
              <label className="grid gap-1 text-sm">
                <span className="font-medium">Deliverables (comma-separated)</span>
                <Input name="deliverables" placeholder="1 reel, 2 stories" />
              </label>
              <label className="grid gap-1 text-sm">
                <span className="font-medium">Description</span>
                <textarea
                  name="description"
                  rows={3}
                  maxLength={4000}
                  className="w-full rounded-md border border-border bg-bg-elevated px-3 py-2 text-sm"
                />
              </label>
              <div>
                <Button type="submit" size="sm">
                  Save draft offer
                </Button>
              </div>
            </form>
          )}
        </>
      )}

      {services.length === 0 ? (
        <EmptyState
          title="No service listings"
          description="Honest empty — create draft offers after you have a page."
          action={
            <Badge variant="warning">{gates.registrationAllowed ? "Empty" : "Gated"}</Badge>
          }
        />
      ) : (
        <ul className="divide-y divide-border border-y border-border">
          {services.map((s) => (
            <li key={s.id} className="flex flex-wrap items-baseline justify-between gap-2 py-3">
              <div>
                <div className="font-medium">{s.title}</div>
                <div className="text-sm text-ink-muted">
                  v{s.version} · ₹{(s.priceMinor / 100).toFixed(0)} · {s.status}
                </div>
              </div>
              <Badge variant="muted">{s.status}</Badge>
            </li>
          ))}
        </ul>
      )}
    </Stack>
  );
}
