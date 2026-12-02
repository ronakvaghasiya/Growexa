import { Input } from "@growexa/ui";
import { DataTable, Pagination } from "@/components/data-table";
import { FilterBar } from "@/components/filter-bar";
import { InlineNotice, PageHeader } from "@/components/gated-panel";
import { StatusChip } from "@/components/status-chip";
import { listAiUsageEvents, pageSize } from "@/lib/admin-data";
import { formatIso, shortId } from "@/lib/admin-format";
import { isAdminFeatureEnabled } from "@/lib/feature-flags";
import { requireAdminSession } from "@/lib/session";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminSession("admin:finance:read");
  const params = await searchParams;
  const page = Number(typeof params.page === "string" ? params.page : "1") || 1;
  const feature = typeof params.feature === "string" ? params.feature : undefined;
  const live = isAdminFeatureEnabled("apiUsageLive");
  const { rows, total } = await listAiUsageEvents({ page, feature });

  return (
    <div className="space-y-6">
      <PageHeader
        title="API usage"
        description="Per-tenant AI usage events from schema. No provider secrets or raw prompts."
      />
      <InlineNotice
        badge={live ? "Live" : "Read-only"}
        title={live ? "Usage metering live" : "Metering read-only"}
        description="Rows come from ai_usage_events. Aggregated billing meters stay separate until apiUsageLive + provider metering."
      />
      <FilterBar submitLabel="Filter" ariaLabel="Filter API usage" clearHref="/admin/api-usage">
        <Input
          name="feature"
          defaultValue={feature ?? ""}
          placeholder="Feature key"
          aria-label="Feature key"
          className="min-w-[12rem] flex-1"
        />
      </FilterBar>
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
        empty="No usage events yet."
      />
      <Pagination
        page={page}
        total={total}
        pageSize={pageSize()}
        basePath="/admin/api-usage"
        query={{ feature }}
      />
    </div>
  );
}
