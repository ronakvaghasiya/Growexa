import Link from "next/link";
import { Input } from "@growexa/ui";
import { DataTable, Pagination } from "@/components/data-table";
import { FilterBar } from "@/components/filter-bar";
import { PageHeader } from "@/components/gated-panel";
import { StatusChip } from "@/components/status-chip";
import { listSupportTickets } from "@/lib/support-data";
import { requireAdminSession } from "@/lib/session";
import { adminSupabaseReady } from "@/lib/supabase";

const PAGE_SIZE = 20;

export default async function AdminSupportPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminSession("admin:support:read");
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : undefined;
  const status = typeof params.status === "string" ? params.status : "all";
  const page = Number(typeof params.page === "string" ? params.page : "1") || 1;

  if (!adminSupabaseReady()) {
    return (
      <div className="space-y-6">
        <PageHeader title="Support" description="Support ticket queue." />
        <p className="text-sm text-ink-muted">Database unconfigured — cannot load tickets.</p>
      </div>
    );
  }

  const { rows, total } = await listSupportTickets({ q, status, page, pageSize: PAGE_SIZE });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Support"
        description="Authorized queue with customer-visible replies and internal notes. No fabricated tickets."
      />
      <FilterBar submitLabel="Filter" ariaLabel="Filter support tickets" clearHref="/admin/support">
        <Input
          name="q"
          defaultValue={q ?? ""}
          placeholder="Search subject"
          aria-label="Search subject"
          className="min-w-[14rem] flex-1"
        />
        <select
          name="status"
          defaultValue={status}
          aria-label="Status"
          className="h-10 rounded-md border border-border bg-bg-elevated px-3 text-sm"
        >
          <option value="all">All statuses</option>
          <option value="open">Open</option>
          <option value="pending">Pending</option>
          <option value="resolved">Resolved</option>
          <option value="closed">Closed</option>
        </select>
      </FilterBar>
      <DataTable
        columns={[
          { key: "subject", label: "Subject" },
          { key: "status", label: "Status" },
          { key: "priority", label: "Priority" },
          { key: "org", label: "Org" },
          { key: "updated", label: "Updated" },
          { key: "actions", label: "" },
        ]}
        rows={rows.map((row) => ({
          subject: row.subject,
          status: <StatusChip value={row.status} />,
          priority: <span className="capitalize">{row.priority}</span>,
          org: <span className="font-mono text-xs">{row.organizationId.slice(0, 8)}…</span>,
          updated: new Date(row.updatedAt).toLocaleString(),
          actions: (
            <Link className="underline-offset-2 hover:underline" href={`/admin/support/${row.id}`}>
              Open
            </Link>
          ),
        }))}
        empty="No support tickets yet."
      />
      <Pagination
        page={page}
        total={total}
        pageSize={PAGE_SIZE}
        basePath="/admin/support"
        query={{ q, status }}
      />
    </div>
  );
}
