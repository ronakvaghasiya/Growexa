import type { Metadata } from "next";
import Link from "next/link";
import { Button, EmptyState, Input } from "@growexa/ui";
import { DataTable, Pagination } from "@/components/crm/data-table";
import { LeadStatusChip } from "@/components/crm/lead-status-chip";
import { ErrorBanner, PageHeader } from "@/components/crm/page-header";
import { LEAD_STATUSES } from "@/lib/crm/lead-status";
import { leadPageSize, listLeads } from "@/lib/crm/leads-data";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Leads" };

export default async function LeadsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const workspace = await requireDashboardWorkspace("/app/leads");
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : undefined;
  const status = typeof params.status === "string" ? params.status : undefined;
  const source = typeof params.source === "string" ? params.source : undefined;
  const page = Number(typeof params.page === "string" ? params.page : "1") || 1;
  const error = typeof params.error === "string" ? params.error : null;
  const imported = typeof params.imported === "string" ? params.imported : null;

  const { rows, total, available } = await listLeads({
    organizationId: workspace.active.organizationId,
    q,
    status,
    source,
    page,
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Leads"
        description={`Tenant-scoped list for ${workspace.active.organization.name}.`}
        actions={
          <>
            <Link href="/app/leads/import">
              <Button variant="outline" size="sm">
                Import CSV
              </Button>
            </Link>
            <Link href="/app/leads/export">
              <Button variant="outline" size="sm">
                Export
              </Button>
            </Link>
            <Link href="/app/leads/new">
              <Button size="sm">New lead</Button>
            </Link>
          </>
        }
      />

      <ErrorBanner code={error} />
      {imported ? (
        <p className="text-sm text-success" role="status">
          Imported {imported} lead(s).
        </p>
      ) : null}

      <form className="flex flex-wrap items-end gap-2" method="get">
        <label className="grid gap-1 text-sm">
          <span className="text-ink-muted">Search</span>
          <Input name="q" defaultValue={q ?? ""} placeholder="Name, email, phone" aria-label="Search leads" />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="text-ink-muted">Stage</span>
          <select
            name="status"
            defaultValue={status ?? ""}
            className="h-10 rounded-md border border-border bg-bg-elevated px-3 text-sm"
            aria-label="Filter by stage"
          >
            <option value="">All</option>
            {LEAD_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          <span className="text-ink-muted">Source</span>
          <Input name="source" defaultValue={source ?? ""} placeholder="Source" aria-label="Filter by source" />
        </label>
        <Button type="submit" variant="secondary" size="sm">
          Filter
        </Button>
      </form>

      {!available ? (
        <EmptyState
          title="Lead data unavailable"
          description="Supabase is unconfigured or the query failed. No mock leads are shown."
        />
      ) : rows.length === 0 ? (
        <EmptyState
          title="No leads yet"
          description="Create a lead manually, import CSV, or wire the signed ingest webhook."
          action={
            <Link href="/app/leads/new">
              <Button size="sm">New lead</Button>
            </Link>
          }
        />
      ) : (
        <>
          <DataTable
            columns={[
              { key: "name", label: "Name" },
              { key: "contact", label: "Contact", className: "hidden md:table-cell" },
              { key: "stage", label: "Stage" },
              { key: "owner", label: "Owner", className: "hidden lg:table-cell" },
              { key: "next", label: "Next action", className: "hidden sm:table-cell" },
              { key: "score", label: "Score", className: "hidden xl:table-cell" },
            ]}
            rows={rows.map((row) => ({
              name: (
                <Link className="font-medium underline-offset-2 hover:underline" href={`/app/leads/${row.id}`}>
                  {row.full_name || row.email || "Untitled lead"}
                </Link>
              ),
              contact: (
                <span className="text-ink-muted">
                  {[row.email, row.phone].filter(Boolean).join(" · ") || "—"}
                </span>
              ),
              stage: <LeadStatusChip status={row.status} />,
              owner: <span className="font-mono text-xs text-ink-muted">{row.owner_user_id?.slice(0, 8) ?? "—"}</span>,
              next: (
                <span className="text-ink-muted">
                  {row.next_action || "—"}
                  {row.next_action_due_at
                    ? ` · ${new Date(row.next_action_due_at).toLocaleDateString()}`
                    : ""}
                </span>
              ),
              score: row.score == null ? "—" : String(row.score),
            }))}
          />
          <Pagination
            page={page}
            total={total}
            pageSize={leadPageSize()}
            basePath="/app/leads"
            query={{ q, status, source }}
          />
        </>
      )}
    </div>
  );
}
