import Link from "next/link";
import { Input } from "@growexa/ui";
import { DataTable, Pagination } from "@/components/data-table";
import { FilterBar } from "@/components/filter-bar";
import { PageHeader } from "@/components/gated-panel";
import { StatusChip } from "@/components/status-chip";
import { pageSize, searchUsers } from "@/lib/admin-data";
import { requireAdminSession } from "@/lib/session";

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminSession("admin:users:read");
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : undefined;
  const page = Number(typeof params.page === "string" ? params.page : "1") || 1;
  const { rows, total } = await searchUsers({ q, page });

  return (
    <div>
      <PageHeader
        title="Users"
        description="Minimal profile directory for platform admins. No credentials or secrets are exposed."
      />
      <FilterBar
        submitLabel="Search"
        ariaLabel="Search users"
        clearHref="/admin/users"
      >
        <Input
          name="q"
          defaultValue={q ?? ""}
          placeholder="Search display name"
          aria-label="Search users"
          className="min-w-[14rem] flex-1"
        />
      </FilterBar>
      <DataTable
        columns={[
          { key: "name", label: "Display name" },
          { key: "id", label: "User id" },
          { key: "onboarding", label: "Onboarding" },
          { key: "actions", label: "" },
        ]}
        rows={rows.map((row) => ({
          name: row.display_name ?? "—",
          id: <span className="font-mono text-xs">{row.id}</span>,
          onboarding: (
            <StatusChip value={row.onboarding_completed_at ? "complete" : "pending"} />
          ),
          actions: (
            <Link className="underline-offset-2 hover:underline" href={`/admin/users/${row.id}`}>
              Detail
            </Link>
          ),
        }))}
        empty="No users found (or database unconfigured)."
      />
      <Pagination page={page} total={total} pageSize={pageSize()} basePath="/admin/users" query={{ q }} />
    </div>
  );
}
