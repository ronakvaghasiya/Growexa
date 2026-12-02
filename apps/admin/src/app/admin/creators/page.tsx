import { Input } from "@growexa/ui";
import { DataTable, Pagination } from "@/components/data-table";
import { FilterBar } from "@/components/filter-bar";
import { InlineNotice, PageHeader } from "@/components/gated-panel";
import { listCreators, pageSize } from "@/lib/admin-data";
import { formatIso, shortId } from "@/lib/admin-format";
import { isAdminFeatureEnabled } from "@/lib/feature-flags";
import { requireAdminSession } from "@/lib/session";

export default async function AdminCreatorsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminSession("admin:creators:read");
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : undefined;
  const page = Number(typeof params.page === "string" ? params.page : "1") || 1;
  const { rows, total } = await listCreators({ q, page });
  const marketplaceLive = isAdminFeatureEnabled("marketplaceLive");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Creators"
        description="Creator directory from tenant-scoped creators table. Marketplace moderation actions stay gated."
      />
      <InlineNotice
        badge={marketplaceLive ? "Live" : "Read-only"}
        title={marketplaceLive ? "Moderation enabled" : "Moderation actions gated"}
        description="Directory remains readable. Profile review requires marketplaceLive + audited reason fields."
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
        empty="No creator rows (or schema unavailable)."
      />
      <Pagination page={page} total={total} pageSize={pageSize()} basePath="/admin/creators" query={{ q }} />
    </div>
  );
}
