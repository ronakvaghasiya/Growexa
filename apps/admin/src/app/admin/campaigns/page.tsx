import { Badge, Input } from "@growexa/ui";
import { DataTable, Pagination } from "@/components/data-table";
import { FilterBar } from "@/components/filter-bar";
import { GatedPanel, PageHeader } from "@/components/gated-panel";
import { listCampaigns, pageSize } from "@/lib/admin-data";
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
      {!live ? (
        <GatedPanel
          title="Live moderation disabled"
          description="Campaign moderation is not enabled yet. Queue stays empty until live moderation is approved."
          badge="Unavailable"
        />
      ) : null}
      <FilterBar submitLabel="Search" ariaLabel="Filter campaigns">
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
          { key: "actions", label: "Moderation" },
        ]}
        rows={rows.map((row) => ({
          name: row.name,
          status: row.status,
          org: <span className="font-mono text-xs">{row.organization_id}</span>,
          actions: <Badge variant="warning">Unavailable</Badge>,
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
