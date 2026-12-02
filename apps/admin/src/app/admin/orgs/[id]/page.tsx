import Link from "next/link";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from "@growexa/ui";
import { ConfirmFields } from "@/components/confirm-form";
import { DataTable } from "@/components/data-table";
import { ErrorBanner, PageHeader, SuccessBanner } from "@/components/gated-panel";
import { StatusChip } from "@/components/status-chip";
import { setOrganizationStatusAction } from "@/lib/admin-actions";
import { getOrganization, listOrgMemberships } from "@/lib/admin-data";
import { requireAdminSession } from "@/lib/session";

export default async function AdminOrgDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminSession("admin:orgs:read");
  const { id } = await params;
  const sp = await searchParams;
  const error = typeof sp.error === "string" ? sp.error : null;
  const updated = typeof sp.updated === "string" ? sp.updated : null;
  const org = await getOrganization(id);
  const memberships = await listOrgMemberships(id);

  if (!org) {
    return (
      <div>
        <PageHeader title="Organization not found" />
        <Link href="/admin/orgs" className="text-sm underline-offset-2 hover:underline">
          Back
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title={org.name} description={`Slug ${org.slug} · ${org.org_type}`} />
      <ErrorBanner code={error} />
      <SuccessBanner flag={updated ? "updated" : null} />

      <div className="flex flex-wrap gap-2">
        <StatusChip value={org.status ?? "active"} />
        <Badge variant="muted">Lead volume: {org.lead_count ?? 0}</Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Membership overview</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={[
              { key: "user", label: "User id" },
              { key: "role", label: "Role" },
              { key: "status", label: "Status" },
              { key: "link", label: "" },
            ]}
            rows={memberships.map((m) => ({
              user: <span className="font-mono text-xs">{m.user_id}</span>,
              role: m.role,
              status: <StatusChip value={m.status} />,
              link: (
                <Link
                  className="text-xs underline-offset-2 hover:underline"
                  href={`/admin/users/${m.user_id}`}
                >
                  User
                </Link>
              ),
            }))}
            empty="No memberships."
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Organization status</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-ink-muted">
            No unauthorized impersonation. Status changes require typing the organization name and
            re-entering your admin email. Audit is written server-side.
          </p>
          {(["paused", "disabled", "active"] as const).map((status) => (
            <form
              key={status}
              action={setOrganizationStatusAction}
              className="max-w-lg space-y-3 rounded-md border border-border p-4"
            >
              <input type="hidden" name="organization_id" value={org.id} />
              <input type="hidden" name="status" value={status} />
              <p className="text-sm font-medium capitalize">Set status → {status}</p>
              <ConfirmFields
                idPrefix={`org-${status}-`}
                confirmLabel={`Type “${org.name}” to confirm`}
                confirmPlaceholder={org.name}
              />
              <Button type="submit" variant={status === "active" ? "secondary" : "danger"} size="sm">
                Confirm {status}
              </Button>
            </form>
          ))}
        </CardContent>
      </Card>

      <Link href="/admin/orgs" className="text-sm underline-offset-2 hover:underline">
        Back to organizations
      </Link>
    </div>
  );
}
