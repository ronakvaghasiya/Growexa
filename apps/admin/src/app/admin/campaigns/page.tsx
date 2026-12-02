import { Input } from "@growexa/ui";
import { DataTable, Pagination } from "@/components/data-table";
import { FilterBar } from "@/components/filter-bar";
import { InlineNotice, PageHeader } from "@/components/gated-panel";
import { StatusChip } from "@/components/status-chip";
import { listCampaigns, pageSize } from "@/lib/admin-data";
import { formatIso, shortId } from "@/lib/admin-format";
import { isAdminFeatureEnabled } from "@/lib/feature-flags";
import { requireAdminSession } from "@/lib/session";

export default async function AdminCampaignsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminSession("admin:campaigns:read");
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : undefined;
  const status = typeof params.status === "string" ? params.status : undefined;
  const page = Number(typeof params.page === "string" ? params.page : "1") || 1;
  const { rows, total } = await listCampaigns({ page, q, status });
  const live = isAdminFeatureEnabled("campaignModerationLive");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Campaigns"
        description="Campaign listing is read-only until moderation is enabled. Status transitions require a reason and are audited."
      />
      <InlineNotice
        badge={live ? "Live" : "Read-only"}
        title={live ? "Moderation enabled" : "Live moderation disabled"}
        description="Listing campaigns from schema. Queue actions stay off until campaignModerationLive."
      />
      <FilterBar
        submitLabel="Search"
        ariaLabel="Filter campaigns"
        clearHref="/admin/campaigns"
      >
        <Input
          name="q"
          defaultValue={q ?? ""}
          placeholder="Search campaign name"
          aria-label="Search campaigns"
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
          { key: "name", label: "Name" },
          { key: "status", label: "Status" },
          { key: "org", label: "Org id" },
          { key: "created", label: "Created" },
        ]}
        rows={rows.map((row) => ({
          name: row.name,
          status: <StatusChip value={row.status} />,
          org: <span className="font-mono text-xs">{shortId(row.organization_id)}</span>,
          created: formatIso(row.created_at),
        }))}
        empty="No campaigns (or database unconfigured)."
      />
      <Pagination
        page={page}
        total={total}
        pageSize={pageSize()}
        basePath="/admin/campaigns"
        query={{ q, status }}
      />
    </div>
  );
}
