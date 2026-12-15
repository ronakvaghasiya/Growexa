import { Input } from "@growexa/ui";
import { DataTable, Pagination } from "@/components/data-table";
import { FilterBar } from "@/components/filter-bar";
import { InlineNotice, GatedPanel, PageHeader } from "@/components/gated-panel";
import { listCreators, pageSize } from "@/lib/admin-data";
import { formatIso, shortId } from "@/lib/admin-format";
import { isAdminFeatureEnabled } from "@/lib/feature-flags";
import { requireAdminSession } from "@/lib/session";
import { adminSupabaseReady } from "@/lib/supabase";

export default async function AdminCreatorsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminSession("admin:creators:read");
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : undefined;
  const page = Number(typeof params.page === "string" ? params.page : "1") || 1;
  const marketplaceLive = isAdminFeatureEnabled("marketplaceLive");
  const reads = isAdminFeatureEnabled("creatorsReadLive");

  if (!reads) {
    return (
      <div className="space-y-6">
        <PageHeader title="Creators" description="Creator directory from tenant-scoped creators table." />
        <GatedPanel
          title="Creators unavailable"
          description="Creators read flag is off. No invented directory inventory."
          badge="Unavailable"
        />
      </div>
    );
  }

  if (!adminSupabaseReady()) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Creators"
          description="Creator directory from tenant-scoped creators table. Marketplace moderation actions stay gated."
        />
        <p className="text-sm text-ink-muted">Database unconfigured — cannot load creators.</p>
      </div>
    );
  }

  const { rows, total } = await listCreators({ q, page });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Creators"
        description="Creator directory from tenant-scoped creators table. Marketplace moderation actions stay gated."
      />
      <InlineNotice
        badge={marketplaceLive ? "Live" : "Not live — pending provider approval"}
        title={marketplaceLive ? "Moderation enabled" : "Reads only — moderation gated"}
        description="Directory remains schema-readable. Profile review requires marketplaceLive + audited reason fields. Empty = 0 creator rows."
      />

      <FilterBar
        submitLabel="Search"
        ariaLabel="Search creators"
        className="mb-0"
        clearHref="/admin/creators"
      >
        <Input
          name="q"
          defaultValue={q ?? ""}
          placeholder="Search creators"
          aria-label="Search creators"
          className="min-w-[14rem] flex-1"
        />
      </FilterBar>

      <DataTable
        columns={[
          { key: "name", label: "Display name" },
          { key: "handle", label: "Handle" },
          { key: "platform", label: "Platform" },
          { key: "org", label: "Org id" },
          { key: "created", label: "Created" },
        ]}
        rows={rows.map((row) => ({
          name: row.display_name,
          handle: row.handle ?? "—",
          platform: row.platform ?? "—",
          org: <span className="font-mono text-xs">{shortId(row.organization_id)}</span>,
          created: formatIso(row.created_at),
        }))}
        empty="No creator rows (honest empty — or schema unavailable)."
      />
      <Pagination page={page} total={total} pageSize={pageSize()} basePath="/admin/creators" query={{ q }} />
    </div>
  );
}
