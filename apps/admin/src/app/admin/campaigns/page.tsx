import { Badge } from "@growexa/ui";
import { DataTable, Pagination } from "@/components/data-table";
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
  const page = Number(typeof params.page === "string" ? params.page : "1") || 1;
  const { rows, total } = await listCampaigns({ page });
  const live = isAdminFeatureEnabled("campaignModerationLive");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Campaigns"
        description="Campaign listing is read-only until campaignModerationLive. Schema ships (SCRUM-19); status transitions require reason + audit."
      />
      {!live ? (
        <GatedPanel
          title="Live moderation disabled"
          description="Schema + gated dashboard scaffolding shipped (SCRUM-19). No live moderation until campaignModerationLive + founder approval."
          badge="Backend gated"
        />
      ) : null}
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
          actions: <Badge variant="warning">Gated</Badge>,
        }))}
        empty="No campaigns."
      />
      <Pagination page={page} total={total} pageSize={pageSize()} basePath="/admin/campaigns" />
    </div>
  );
}
