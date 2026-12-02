import Link from "next/link";
import { Input } from "@growexa/ui";
import { DataTable, Pagination } from "@/components/data-table";
import { FilterBar } from "@/components/filter-bar";
import { PageHeader } from "@/components/gated-panel";
import { StatusChip } from "@/components/status-chip";
import { listOrganizations, pageSize } from "@/lib/admin-data";
import { requireAdminSession } from "@/lib/session";

export default async function AdminBrandsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminSession("admin:brands:read");
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : undefined;
  const page = Number(typeof params.page === "string" ? params.page : "1") || 1;
  const { rows, total } = await listOrganizations({ orgType: "brand", q, page });

  return (
    <div>
      <PageHeader
        title="Brands"
        description="Brand workspace listing with controlled status via organization detail. No unauthorized impersonation."
      />
      <FilterBar submitLabel="Search" ariaLabel="Search brands" clearHref="/admin/brands">
        <Input
          name="q"
          defaultValue={q ?? ""}
          placeholder="Search brands"
          aria-label="Search brands"
          className="min-w-[14rem] flex-1"
        />
      </FilterBar>
      <DataTable
        columns={[
          { key: "name", label: "Brand" },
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
        empty="No brand workspaces."
      />
      <Pagination page={page} total={total} pageSize={pageSize()} basePath="/admin/brands" query={{ q }} />
    </div>
  );
}
