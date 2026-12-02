import type { Metadata } from "next";
import Link from "next/link";
import { Button, EmptyState, Input } from "@growexa/ui";
import { DataTable, Pagination } from "@/components/crm/data-table";
import { FilterField, FilterToolbar } from "@/components/crm/filter-toolbar";
import { selectControlClassName } from "@/components/crm/form-control";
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
        description={`${workspace.active.organization.name} · tenant-scoped list`}
        actions={
          <>
            <Link href="/app/leads/import">
              <Button variant="outline" size="sm">
                Import CSV
              </Button>
            </Link>
            <Link
              href={(() => {
                const params = new URLSearchParams();
                if (q) params.set("q", q);
                if (status) params.set("status", status);
                if (source) params.set("source", source);
                const qs = params.toString();
                return qs ? `/app/leads/export?${qs}` : "/app/leads/export";
              })()}
            >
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

      <FilterToolbar ariaLabel="Lead filters">
        <FilterField label="Search">
          <Input name="q" defaultValue={q ?? ""} placeholder="Name, email, phone" aria-label="Search leads" />
        </FilterField>
        <FilterField label="Stage" className="min-w-[8rem] flex-none">
          <select
            name="status"
            defaultValue={status ?? ""}
            className={selectControlClassName}
            aria-label="Filter by stage"
          >
            <option value="">All</option>
            {LEAD_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </FilterField>
        <FilterField label="Source" className="min-w-[8rem] flex-none">
          <Input name="source" defaultValue={source ?? ""} placeholder="Source" aria-label="Filter by source" />
        </FilterField>
        <Button type="submit" variant="secondary" size="sm" className="mb-0.5">
          Apply
        </Button>
      </FilterToolbar>

      {!available ? (
        <EmptyState
          title="Lead data unavailable"
          description="Database is unconfigured or the query failed. No mock leads are shown."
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
            caption="Leads"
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
                <Link
                  className="font-medium underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus"
                  href={`/app/leads/${row.id}`}
                >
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
