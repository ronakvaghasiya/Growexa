import { Input } from "@growexa/ui";
import { DataTable, Pagination } from "@/components/data-table";
import { FilterBar } from "@/components/filter-bar";
import { InlineNotice, GatedPanel, PageHeader } from "@/components/gated-panel";
import { StatusChip } from "@/components/status-chip";
import { listRegionalMediaPages, pageSize } from "@/lib/admin-data";
import { formatIso, shortId } from "@/lib/admin-format";
import { isAdminFeatureEnabled } from "@/lib/feature-flags";
import { requireAdminSession } from "@/lib/session";
import { adminSupabaseReady } from "@/lib/supabase";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminSession("admin:media:read");
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : undefined;
  const status = typeof params.status === "string" ? params.status : undefined;
  const page = Number(typeof params.page === "string" ? params.page : "1") || 1;
  const live = isAdminFeatureEnabled("regionalMediaLive");
  const reads = isAdminFeatureEnabled("regionalMediaReadLive");

  if (!reads) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Regional media"
          description="Privileged surface — ownership verification, import preview, and moderation."
        />
        <GatedPanel
          title="Regional media unavailable"
          description="Regional media read flag is off. No fabricated pages."
          badge="Unavailable"
        />
      </div>
    );
  }

  if (!adminSupabaseReady()) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Regional media"
          description="Schema-backed page directory. Import and ownership mutations stay gated."
        />
        <p className="text-sm text-ink-muted">Database unconfigured — cannot load media pages.</p>
      </div>
    );
  }

  const { rows, total } = await listRegionalMediaPages({ q, status, page });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Regional media"
        description="Pages from regional_media_pages. Empty = 0 rows. Production Gujarat CSV needs an authorized source (SCRUM-227). Local fixture import is labeled and E2E-only."
      />
      <InlineNotice
        badge={live ? "Live" : "Not live — pending provider approval"}
        title={live ? "Regional media mutations may be enabled" : "Reads unlocked — commercial import still gated"}
        description="Listing is schema-backed. Use Import CSV for authorized or local-dev fixture batches. Never claim directory inventory without verified rows."
      />
      <p className="text-sm">
        <a className="text-brand underline" href="/admin/media/import">
          Import CSV (authorized / local fixture)
        </a>
      </p>
      <FilterBar
        submitLabel="Search"
        ariaLabel="Filter regional media pages"
        clearHref="/admin/media"
      >
        <Input
          name="q"
          defaultValue={q ?? ""}
          placeholder="Search display name or handle"
          aria-label="Search media pages"
          className="min-w-[14rem] flex-1"
        />
        <Input
          name="status"
          defaultValue={status ?? ""}
          placeholder="Status"
          aria-label="Filter by status"
          className="min-w-[8rem] max-w-[10rem]"
        />
      </FilterBar>
      <DataTable
        columns={[
          { key: "name", label: "Display name" },
          { key: "handle", label: "Handle" },
          { key: "platform", label: "Platform" },
          { key: "status", label: "Status" },
          { key: "verified", label: "Ownership" },
          { key: "org", label: "Org id" },
          { key: "created", label: "Created" },
        ]}
        rows={rows.map((row) => ({
          name: row.display_name,
          handle: row.handle,
          platform: row.platform,
          status: <StatusChip value={row.status} />,
          verified: row.ownership_verified ? "Verified" : "Unverified",
          org: <span className="font-mono text-xs">{shortId(row.organization_id)}</span>,
          created: formatIso(row.created_at),
        }))}
        empty="No regional media pages (honest empty — or schema unavailable)."
      />
      <Pagination
        page={page}
        total={total}
        pageSize={pageSize()}
        basePath="/admin/media"
        query={{ q, status }}
      />
    </div>
  );
}
