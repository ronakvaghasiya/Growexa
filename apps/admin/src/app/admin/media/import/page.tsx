import { Badge, Button, Input } from "@growexa/ui";
import { InlineNotice, PageHeader } from "@/components/gated-panel";
import { commitRegionalMediaCsvAction } from "@/lib/regional-import-actions";
import { requireAdminSession } from "@/lib/session";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

function fixtureAllowed(): boolean {
  const v = process.env.GROWEXA_REGIONAL_MEDIA_IMPORT_FIXTURE?.trim().toLowerCase();
  const live = process.env.GROWEXA_REGIONAL_MEDIA_IMPORT_LIVE?.trim().toLowerCase();
  return v === "1" || v === "true" || live === "1" || live === "true";
}

function loadFixtureSample(): string {
  try {
    return readFileSync(
      resolve(process.cwd(), "../../e2e/fixtures/regional-media-gujarat-sample.csv"),
      "utf8",
    );
  } catch {
    return "platform,handle,display_name,page_url,region_id,category\ninstagram,local_dev_ahmedabad_news,Local Dev Ahmedabad News,https://example.com/local-dev,in-gj-ahmedabad,news\n";
  }
}

export default async function RegionalMediaImportPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminSession("admin:media:moderate");
  const params = await searchParams;
  const error = typeof params.error === "string" ? params.error : null;
  const applied = typeof params.applied === "string" ? params.applied : null;
  const allowed = fixtureAllowed();
  const sample = loadFixtureSample();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Regional media CSV import"
        description="Authorized source required for production Gujarat directory (SCRUM-227). Local fixture CSV is labeled [local-dev-fixture] and is for E2E/dev only — never presented as live customers."
      />
      <InlineNotice
        badge={allowed ? "Import path open (local/fixture)" : "Import gated"}
        title="Set GROWEXA_REGIONAL_MEDIA_IMPORT_FIXTURE=true for local fixture commits"
        description="Production import additionally needs GROWEXA_REGIONAL_MEDIA_IMPORT_LIVE + an owner-supplied authorized CSV. Do not scrape."
      />

      {error ? (
        <p className="text-sm text-danger" role="alert">
          Import error: {error}
        </p>
      ) : null}
      {applied ? (
        <p className="text-sm text-success">
          Applied {applied} page(s). Batch {String(params.batch ?? "")}.
        </p>
      ) : null}

      {!allowed ? (
        <Badge variant="warning">Unavailable until IMPORT_FIXTURE or IMPORT_LIVE env</Badge>
      ) : (
        <form action={commitRegionalMediaCsvAction} className="grid max-w-2xl gap-3">
          <Input
            name="organizationId"
            required
            placeholder="Target organization UUID"
            aria-label="Organization id"
          />
          <Input
            name="sourceName"
            required
            defaultValue="Local E2E fixture CSV"
            aria-label="Source name"
          />
          <Input
            name="sourceDate"
            required
            defaultValue="2026-12-15"
            aria-label="Source date"
          />
          <Input
            name="permissionNote"
            required
            defaultValue="local-dev-fixture · owner must replace with authorized Gujarat source for production"
            aria-label="Permission note"
          />
          <input type="hidden" name="fixtureMode" value="1" />
          <label className="text-sm">
            CSV
            <textarea
              name="csv"
              required
              rows={10}
              defaultValue={sample}
              className="mt-1 w-full rounded-md border border-border bg-transparent px-3 py-2 font-mono text-xs"
              aria-label="CSV content"
            />
          </label>
          <Button type="submit" size="sm">
            Commit fixture import
          </Button>
        </form>
      )}
    </div>
  );
}
