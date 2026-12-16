import type { Metadata } from "next";
import { Badge, Button, Input, Stack } from "@growexa/ui";
import { ErrorBanner, PageHeader } from "@/components/crm/page-header";
import { GatedPanel } from "@/components/gated-panel";
import { getRegionalMediaGates } from "@/lib/regional-media";
import { registerMediaPageAction } from "@/lib/regional-media/registration-actions";
import { GUJARAT_REGIONS } from "@/lib/regional-media/regions";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Media page registration" };

export default async function MediaOwnerHomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireDashboardWorkspace("/app/media");
  const gates = getRegionalMediaGates();
  const params = await searchParams;
  const error = typeof params.error === "string" ? params.error : null;
  const registered = params.registered === "1";

  return (
    <Stack className="gap-6">
      <PageHeader
        title="Media pages"
        description="Register regional media pages with validated handles/URLs. Unpublished until ownership review; duplicates blocked."
      />

      {!gates.registrationAllowed ? (
        <GatedPanel
          title="Registration not live"
          description={
            gates.directoryReadAllowed
              ? "Owner registration submits stay gated. Read shell shows honest empty — zero pages ≠ invented directory."
              : "Owner registration submits stay off until regionalMediaLive or localCatalogWrites."
          }
          badge="Not live — pending provider approval"
        />
      ) : (
        <>
          {!gates.regionalMediaLiveFlag ? (
            <Badge variant="warning">Local registration path — not commercially live</Badge>
          ) : null}
          {registered ? (
            <p className="text-sm text-success" role="status">
              Media page draft saved. Stays unpublished until ownership review.
            </p>
          ) : null}
          <ErrorBanner code={error} />
          <form action={registerMediaPageAction} className="grid max-w-xl gap-3">
            <label className="grid gap-1 text-sm">
              <span className="font-medium">Display name</span>
              <Input name="displayName" required maxLength={160} />
            </label>
            <label className="grid gap-1 text-sm">
              <span className="font-medium">Platform</span>
              <Input name="platform" required maxLength={40} placeholder="instagram" />
            </label>
            <label className="grid gap-1 text-sm">
              <span className="font-medium">Handle</span>
              <Input name="handle" required maxLength={64} placeholder="my_page" />
            </label>
            <label className="grid gap-1 text-sm">
              <span className="font-medium">Page URL (https)</span>
              <Input name="pageUrl" type="url" placeholder="https://instagram.com/my_page" />
            </label>
            <label className="grid gap-1 text-sm">
              <span className="font-medium">Category</span>
              <Input name="category" defaultValue="other" placeholder="news|lifestyle|other" />
            </label>
            <label className="grid gap-1 text-sm">
              <span className="font-medium">Region IDs (comma-separated)</span>
              <Input
                name="regionIds"
                placeholder={GUJARAT_REGIONS.slice(0, 3).map((r) => r.id).join(",")}
              />
              <span className="text-xs text-ink-muted">
                Canonical Gujarat IDs only — unknown IDs are rejected.
              </span>
            </label>
            <label className="grid gap-1 text-sm">
              <span className="font-medium">Headline</span>
              <Input name="headline" maxLength={200} />
            </label>
            <label className="grid gap-1 text-sm">
              <span className="font-medium">Private email</span>
              <Input name="privateEmail" type="email" />
            </label>
            <div>
              <Button type="submit" size="sm">
                Save draft page
              </Button>
            </div>
          </form>
        </>
      )}
    </Stack>
  );
}
