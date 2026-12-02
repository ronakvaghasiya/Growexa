import Link from "next/link";
import { Input } from "@growexa/ui";
import { DataTable, Pagination } from "@/components/data-table";
import { FilterBar } from "@/components/filter-bar";
import { PageHeader } from "@/components/gated-panel";
import { StatusChip } from "@/components/status-chip";
import { listOrganizations, pageSize } from "@/lib/admin-data";
import { requireAdminSession } from "@/lib/session";

export default async function AdminAgenciesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminSession("admin:agencies:read");
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : undefined;
  const page = Number(typeof params.page === "string" ? params.page : "1") || 1;
  const { rows, total } = await listOrganizations({ orgType: "agency", q, page });

  return (
    <div>
      <PageHeader
        title="Agencies"
        description="Agency workspace listing and membership overview via org detail. Cross-workspace mods require authorization."
      />
      <FilterBar submitLabel="Search" ariaLabel="Search agencies" clearHref="/admin/agencies">
        <Input
          name="q"
          defaultValue={q ?? ""}
          placeholder="Search agencies"
          aria-label="Search agencies"
          className="min-w-[14rem] flex-1"
        />
      </FilterBar>
      <DataTable
        columns={[
          { key: "name", label: "Agency" },
          { key: "status", label: "Status" },
          { key: "leads", label: "Lead volume" },
          { key: "actions", label: "" },
        ]}
        rows={rows.map((row) => ({
          name: (
            <div>
              <div>{row.name}</div>
              <div className="font-mono text-xs text-ink-muted">{row.slug}</div>
            </div>
          ),
          status: <StatusChip value={row.status ?? "active"} />,
          leads: <span className="tabular-nums">{row.lead_count ?? 0}</span>,
          actions: (
            <Link className="underline-offset-2 hover:underline" href={`/admin/orgs/${row.id}`}>
              Manage
            </Link>
          ),
        }))}
        empty="No agency workspaces."
      />
      <Pagination page={page} total={total} pageSize={pageSize()} basePath="/admin/agencies" query={{ q }} />
    </div>
  );
}
