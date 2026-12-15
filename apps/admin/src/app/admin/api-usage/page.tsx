import { Input } from "@growexa/ui";
import { DataTable, Pagination } from "@/components/data-table";
import { FilterBar } from "@/components/filter-bar";
import { InlineNotice, GatedPanel, PageHeader } from "@/components/gated-panel";
import { StatusChip } from "@/components/status-chip";
import { listAiUsageEvents, pageSize } from "@/lib/admin-data";
import { formatIso, shortId } from "@/lib/admin-format";
import { ADMIN_FEATURE_FLAGS } from "@/lib/feature-flags";
import { requireAdminSession } from "@/lib/session";
import { adminSupabaseReady } from "@/lib/supabase";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminSession("admin:finance:read");
  const params = await searchParams;
  const page = Number(typeof params.page === "string" ? params.page : "1") || 1;
  const feature = typeof params.feature === "string" ? params.feature : undefined;
  const orgId = typeof params.organization_id === "string" ? params.organization_id : undefined;
  const status = typeof params.status === "string" ? params.status : undefined;

  if (!ADMIN_FEATURE_FLAGS.apiUsageLive) {
    return (
      <div className="space-y-6">
        <PageHeader title="API usage" description="Per-tenant AI usage events." />
        <GatedPanel
          title="API usage unavailable"
          description="Usage schema or ops flag is off. No invented token totals."
          badge="Unavailable"
        />
      </div>
    );
  }

  if (!adminSupabaseReady()) {
    return (
      <div className="space-y-6">
        <PageHeader title="API usage" description="Per-tenant AI usage events from schema." />
        <p className="text-sm text-ink-muted">Database unconfigured — cannot load usage events.</p>
      </div>
    );
  }

  const { rows, total } = await listAiUsageEvents({
    page,
    feature,
    organizationId: orgId,
    status,
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="API usage"
        description="Per-tenant AI usage events from ai_usage_events. No provider secrets or raw prompts. Empty = 0 events."
      />
      <InlineNotice
        badge="Schema reads"
        title="Usage events live"
        description="Rows come from ai_usage_events only. Aggregated billing meters and INR cost rollups stay separate until provider metering is approved."
      />
      <FilterBar submitLabel="Filter" ariaLabel="Filter API usage" clearHref="/admin/api-usage">
        <Input
          name="organization_id"
          defaultValue={orgId ?? ""}
          placeholder="Organization id"
          aria-label="Organization id"
          className="min-w-[14rem] flex-1 font-mono text-xs"
        />
        <Input
          name="feature"
          defaultValue={feature ?? ""}
          placeholder="Feature key"
          aria-label="Feature key"
          className="min-w-[10rem] flex-1"
        />
        <select
          name="status"
          defaultValue={status ?? ""}
          aria-label="Status"
          className="h-10 rounded-md border border-border bg-bg-elevated px-3 text-sm"
        >
          <option value="">All statuses</option>
          <option value="ok">ok</option>
          <option value="error">error</option>
          <option value="skipped">skipped</option>
        </select>
      </FilterBar>
      <p className="text-xs text-ink-muted tabular-nums">
        {total} event{total === 1 ? "" : "s"}
      </p>
      <DataTable
        columns={[
          { key: "when", label: "When" },
          { key: "org", label: "Org" },
          { key: "feature", label: "Feature" },
          { key: "model", label: "Model" },
          { key: "tokens", label: "Tokens in/out" },
          { key: "status", label: "Status" },
        ]}
        rows={rows.map((row) => ({
          when: formatIso(row.created_at),
          org: <span className="font-mono text-xs">{shortId(row.organization_id)}</span>,
          feature: row.feature,
          model: row.model ?? "—",
          tokens: (
            <span className="tabular-nums">
              {row.input_tokens ?? 0}/{row.output_tokens ?? 0}
            </span>
          ),
          status: <StatusChip value={row.status} />,
        }))}
        empty="0 usage events yet (Studio idle or AI provider unset)."
      />
      <Pagination
        page={page}
        total={total}
        pageSize={pageSize()}
        basePath="/admin/api-usage"
        query={{ feature, organization_id: orgId, status }}
      />
    </div>
  );
}
