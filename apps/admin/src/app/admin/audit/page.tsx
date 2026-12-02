import { Input } from "@growexa/ui";
import { DataTable, Pagination } from "@/components/data-table";
import { FilterBar } from "@/components/filter-bar";
import { PageHeader } from "@/components/gated-panel";
import { listAuditLogs, pageSize } from "@/lib/admin-data";
import { requireAdminSession } from "@/lib/session";

function redactMetadata(meta: Record<string, unknown>): string {
  const clone: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(meta ?? {})) {
    const key = k.toLowerCase();
    if (key.includes("secret") || key.includes("token") || key.includes("password") || key.includes("key")) {
      clone[k] = "[redacted]";
    } else {
      clone[k] = v;
    }
  }
  return JSON.stringify(clone);
}

export default async function AdminAuditPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminSession("admin:audit:read");
  const params = await searchParams;
  const action = typeof params.action === "string" ? params.action : undefined;
  const actor = typeof params.actor === "string" ? params.actor : undefined;
  const page = Number(typeof params.page === "string" ? params.page : "1") || 1;
  const { rows, total } = await listAuditLogs({ action, actor, page });

  return (
    <div>
      <PageHeader
        title="Audit logs"
        description="Append-only privileged events. Ordinary admins cannot alter history. Secrets in metadata are redacted in the UI."
      />
      <FilterBar ariaLabel="Filter audit logs">
        <Input
          name="action"
          defaultValue={action ?? ""}
          placeholder="Filter action"
          aria-label="Filter action"
          className="min-w-[12rem] flex-1"
        />
        <Input
          name="actor"
          defaultValue={actor ?? ""}
          placeholder="Actor user id"
          aria-label="Filter actor"
          className="min-w-[12rem] flex-1"
        />
      </FilterBar>
      <DataTable
        columns={[
          { key: "when", label: "When" },
          { key: "actor", label: "Actor" },
          { key: "action", label: "Action" },
          { key: "target", label: "Target" },
          { key: "outcome", label: "Outcome" },
          { key: "meta", label: "Metadata", className: "max-w-[20rem] truncate" },
        ]}
        rows={rows.map((row) => ({
          when: new Date(row.created_at).toISOString(),
          actor: <span className="font-mono text-xs">{row.actor_user_id ?? "—"}</span>,
          action: row.action,
          target: (
            <span className="font-mono text-xs">
              {row.entity_type}:{row.entity_id ?? "—"}
            </span>
          ),
          outcome: row.outcome ?? "success",
          meta: <span className="font-mono text-xs">{redactMetadata(row.metadata ?? {})}</span>,
        }))}
        empty="No audit events."
      />
      <Pagination
        page={page}
        total={total}
        pageSize={pageSize()}
        basePath="/admin/audit"
        query={{ action, actor }}
      />
    </div>
  );
}
