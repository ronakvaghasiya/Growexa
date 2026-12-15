import Link from "next/link";
import { DataTable, Pagination } from "@/components/data-table";
import { FilterBar } from "@/components/filter-bar";
import { PageHeader } from "@/components/gated-panel";
import { StatusChip } from "@/components/status-chip";
import { listModerationReviews } from "@/lib/moderation-data";
import { requireAdminSession } from "@/lib/session";
import { adminSupabaseReady } from "@/lib/supabase";

const PAGE_SIZE = 20;

export default async function AdminModerationPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminSession("admin:creators:moderate");
  const params = await searchParams;
  const status = typeof params.status === "string" ? params.status : "all";
  const page = Number(typeof params.page === "string" ? params.page : "1") || 1;

  if (!adminSupabaseReady()) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Moderation"
          description="Abuse reports and content moderation for marketplace reviews."
        />
        <p className="text-sm text-ink-muted">Database unconfigured — cannot load queue.</p>
      </div>
    );
  }

  const { rows, total } = await listModerationReviews({ status, page, pageSize: PAGE_SIZE });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Moderation"
        description="Pending and reported marketplace reviews. Publish/reject is audited; marketplaceLive stays off."
      />
      <FilterBar
        submitLabel="Filter"
        ariaLabel="Filter moderation queue"
        clearHref="/admin/moderation"
      >
        <select
          name="status"
          defaultValue={status}
          aria-label="Status"
          className="h-10 rounded-md border border-border bg-bg-elevated px-3 text-sm"
        >
          <option value="all">Pending + reported</option>
          <option value="pending">Pending</option>
          <option value="reported">Reported</option>
          <option value="published">Published</option>
          <option value="rejected">Rejected</option>
        </select>
      </FilterBar>
      <DataTable
        columns={[
          { key: "status", label: "Status" },
          { key: "rating", label: "Rating" },
          { key: "body", label: "Body" },
          { key: "org", label: "Org" },
          { key: "created", label: "Created" },
          { key: "actions", label: "" },
        ]}
        rows={rows.map((row) => ({
          status: <StatusChip value={row.status} />,
          rating: String(row.rating),
          body: (
            <span className="line-clamp-2 text-sm">
              {row.body?.trim() || "—"}
              {row.abuseReportReason ? (
                <span className="mt-1 block text-xs text-ink-muted">
                  Report: {row.abuseReportReason}
                </span>
              ) : null}
            </span>
          ),
          org: <span className="font-mono text-xs">{row.organizationId.slice(0, 8)}…</span>,
          created: new Date(row.createdAt).toLocaleString(),
          actions: (
            <Link
              className="underline-offset-2 hover:underline"
              href={`/admin/moderation/${row.id}`}
            >
              Open
            </Link>
          ),
        }))}
        empty="Honest empty — no pending or reported reviews."
      />
      <Pagination
        page={page}
        total={total}
        pageSize={PAGE_SIZE}
        basePath="/admin/moderation"
        query={{ status }}
      />
    </div>
  );
}
