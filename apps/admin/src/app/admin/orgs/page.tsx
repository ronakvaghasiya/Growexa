import Link from "next/link";
import { Button, Card, CardContent, CardHeader, CardTitle, Input } from "@growexa/ui";
import { ConfirmFields } from "@/components/confirm-form";
import { DataTable, Pagination } from "@/components/data-table";
import { FilterBar } from "@/components/filter-bar";
import { ErrorBanner, PageHeader } from "@/components/gated-panel";
import { createOrganizationAction } from "@/lib/admin-actions";
import { listOrganizations, pageSize } from "@/lib/admin-data";
import { requireAdminSession } from "@/lib/session";

export default async function AdminOrgsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminSession("admin:orgs:read");
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : undefined;
  const page = Number(typeof params.page === "string" ? params.page : "1") || 1;
  const error = typeof params.error === "string" ? params.error : null;
  const { rows, total } = await listOrganizations({ q, page });

  return (
    <div className="space-y-8">
      <PageHeader
        title="Organizations"
        description="Create and review tenants. Disable requires typed confirmation + email reauth."
      />
      <ErrorBanner code={error} />

      <FilterBar submitLabel="Search" ariaLabel="Search organizations">
        <Input
          name="q"
          defaultValue={q ?? ""}
          placeholder="Search name or slug"
          aria-label="Search organizations"
          className="min-w-[14rem] flex-1"
        />
      </FilterBar>

      <DataTable
        columns={[
          { key: "name", label: "Name" },
          { key: "type", label: "Type" },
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
          type: row.org_type,
          status: row.status ?? "active",
          leads: row.lead_count ?? 0,
          actions: (
            <Link className="underline-offset-2 hover:underline" href={`/admin/orgs/${row.id}`}>
              Detail
            </Link>
          ),
        }))}
        empty="No organizations (or database unconfigured)."
      />
      <Pagination page={page} total={total} pageSize={pageSize()} basePath="/admin/orgs" query={{ q }} />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Create organization</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={createOrganizationAction} className="grid max-w-xl gap-3">
            <label className="text-sm font-medium" htmlFor="name">
              Name
            </label>
            <Input id="name" name="name" required maxLength={160} />
            <label className="text-sm font-medium" htmlFor="slug">
              Slug
            </label>
            <Input id="slug" name="slug" required pattern="^[a-z0-9]+(?:-[a-z0-9]+)*$" />
            <label className="text-sm font-medium" htmlFor="org_type">
              Type
            </label>
            <select
              id="org_type"
              name="org_type"
              className="h-10 rounded-md border border-border bg-bg-elevated px-3 text-sm"
              defaultValue="agency"
            >
              <option value="agency">Agency</option>
              <option value="business">Business</option>
              <option value="brand">Brand</option>
              <option value="creator">Creator</option>
            </select>
            <label className="text-sm font-medium" htmlFor="invite_email">
              Invite email (logged only — invite delivery deferred)
            </label>
            <Input id="invite_email" name="invite_email" type="email" />
            <ConfirmFields />
            <Button type="submit">Create organization</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
