import Link from "next/link";
import { DataTable, Pagination } from "@/components/data-table";
import { FilterBar } from "@/components/filter-bar";
import { PageHeader } from "@/components/gated-panel";
import { StatusChip } from "@/components/status-chip";
import { listVerificationRequests } from "@/lib/verification-data";
import { requireAdminSession } from "@/lib/session";
import { adminSupabaseReady } from "@/lib/supabase";
import { isAdminFeatureEnabled } from "@/lib/feature-flags";

const PAGE_SIZE = 20;

export default async function AdminVerificationPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminSession("admin:verification:review");
  const params = await searchParams;
  const kindRaw = typeof params.kind === "string" ? params.kind : "all";
  const kind =
    kindRaw === "marketplace" || kindRaw === "regional" || kindRaw === "all"
      ? kindRaw
      : "all";
  const status = typeof params.status === "string" ? params.status : "submitted";
  const page = Number(typeof params.page === "string" ? params.page : "1") || 1;
  const queueLive = isAdminFeatureEnabled("verificationQueueLive");

  if (!queueLive) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Verification"
          description="Ownership evidence review queue. Private evidence paths only."
        />
        <p className="text-sm text-ink-muted">
          Verification queue flag is off. Marketplace/regional discovery remains gated separately.
        </p>
      </div>
    );
  }

  if (!adminSupabaseReady()) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Verification"
          description="Ownership evidence review queue. Private evidence paths only."
        />
        <p className="text-sm text-ink-muted">Database unconfigured — cannot load queue.</p>
      </div>
    );
  }

  const { rows, total } = await listVerificationRequests({
    kind,
    status,
    page,
    pageSize: PAGE_SIZE,
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Verification"
        description="Marketplace + regional ownership evidence. Approve/reject is audited; does not flip marketplaceLive or regionalMediaLive."
      />
      <FilterBar
        submitLabel="Filter"
        ariaLabel="Filter verification requests"
        clearHref="/admin/verification"
      >
        <select
          name="kind"
          defaultValue={kind}
          aria-label="Queue kind"
          className="h-10 rounded-md border border-border bg-bg-elevated px-3 text-sm"
        >
          <option value="all">All queues</option>
          <option value="marketplace">Marketplace</option>
          <option value="regional">Regional media</option>
        </select>
        <select
          name="status"
          defaultValue={status}
          aria-label="Status"
          className="h-10 rounded-md border border-border bg-bg-elevated px-3 text-sm"
        >
          <option value="all">All statuses</option>
          <option value="submitted">Submitted</option>
          <option value="in_review">In review</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </FilterBar>
      <DataTable
        columns={[
          { key: "kind", label: "Queue" },
          { key: "status", label: "Status" },
          { key: "org", label: "Org" },
          { key: "evidence", label: "Evidence path" },
          { key: "updated", label: "Updated" },
          { key: "actions", label: "" },
        ]}
        rows={rows.map((row) => ({
          kind: <span className="capitalize">{row.kind}</span>,
          status: <StatusChip value={row.status} />,
          org: <span className="font-mono text-xs">{row.organizationId.slice(0, 8)}…</span>,
          evidence: (
            <span className="font-mono text-xs text-ink-muted" title={row.evidencePath}>
              {row.evidencePath.length > 36
                ? `${row.evidencePath.slice(0, 36)}…`
                : row.evidencePath}
            </span>
          ),
          updated: new Date(row.updatedAt).toLocaleString(),
          actions: (
            <Link
              className="underline-offset-2 hover:underline"
              href={`/admin/verification/${row.kind}/${row.id}`}
            >
              Review
            </Link>
          ),
        }))}
        empty="Honest empty — no verification submissions in this filter."
      />
      <Pagination
        page={page}
        total={total}
        pageSize={PAGE_SIZE}
        basePath="/admin/verification"
        query={{ kind, status }}
      />
    </div>
  );
}
