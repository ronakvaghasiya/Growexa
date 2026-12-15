import { Input } from "@growexa/ui";
import { DataTable, Pagination } from "@/components/data-table";
import { FilterBar } from "@/components/filter-bar";
import { InlineNotice, GatedPanel, PageHeader } from "@/components/gated-panel";
import { StatusChip } from "@/components/status-chip";
import { listCampaigns, pageSize } from "@/lib/admin-data";
import { formatIso, shortId } from "@/lib/admin-format";
import { isAdminFeatureEnabled } from "@/lib/feature-flags";
import { requireAdminSession } from "@/lib/session";
import { adminSupabaseReady } from "@/lib/supabase";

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
  const moderationLive = isAdminFeatureEnabled("campaignModerationLive");
  const reads = isAdminFeatureEnabled("campaignsReadLive");

  if (!reads) {
    return (
      <div className="space-y-6">
        <PageHeader title="Campaigns" description="Campaign listing from schema." />
        <GatedPanel
          title="Campaigns unavailable"
          description="Campaigns read flag is off. No invented campaigns or GMV."
          badge="Unavailable"
        />
      </div>
    );
  }

  if (!adminSupabaseReady()) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Campaigns"
          description="Campaign listing is read-only until moderation is enabled."
        />
        <p className="text-sm text-ink-muted">Database unconfigured — cannot load campaigns.</p>
      </div>
    );
  }

  const { rows, total } = await listCampaigns({ page, q, status });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Campaigns"
        description="Campaign listing is read-only until moderation is enabled. Status transitions require a reason and are audited."
      />
      <InlineNotice
        badge={moderationLive ? "Live" : "Not live — pending provider approval"}
        title={moderationLive ? "Moderation enabled" : "Reads only — live moderation gated"}
        description="Listing campaigns from schema. Queue actions stay off until campaignModerationLive. Empty = 0 campaigns — never invent spend."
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
        empty="No campaigns (honest empty — or database unconfigured)."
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
