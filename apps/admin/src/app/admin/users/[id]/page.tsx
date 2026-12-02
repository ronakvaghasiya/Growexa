import Link from "next/link";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input } from "@growexa/ui";
import { ConfirmFields } from "@/components/confirm-form";
import { DataTable } from "@/components/data-table";
import { ErrorBanner, PageHeader, SuccessBanner } from "@/components/gated-panel";
import { StatusChip } from "@/components/status-chip";
import { setMembershipStatusAction } from "@/lib/admin-actions";
import { getUserDetail } from "@/lib/admin-data";
import { requireAdminSession } from "@/lib/session";

export default async function AdminUserDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminSession("admin:users:read");
  const { id } = await params;
  const sp = await searchParams;
  const error = typeof sp.error === "string" ? sp.error : null;
  const updated = typeof sp.updated === "string" ? sp.updated : null;
  const { profile, memberships, isPlatformAdmin } = await getUserDetail(id);

  return (
    <div className="space-y-6">
      <PageHeader
        title={profile?.display_name ?? "User"}
        description="Controlled membership status only — no password/MFA secrets."
      />
      <ErrorBanner code={error} />
      <SuccessBanner flag={updated ? "updated" : null} />
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Identity</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p>
            <span className="text-ink-muted">User id:</span>{" "}
            <span className="font-mono text-xs">{id}</span>
          </p>
          <p>
            <span className="text-ink-muted">Platform admin:</span>{" "}
            {isPlatformAdmin ? <Badge>Yes</Badge> : <Badge variant="warning">No</Badge>}
          </p>
          <p className="flex flex-wrap items-center gap-2">
            <span className="text-ink-muted">Onboarding:</span>
            <StatusChip value={profile?.onboarding_completed_at ? "complete" : "pending"} />
          </p>
          <p className="text-ink-muted">
            Platform admin rows are operator-provisioned only — no self-promotion from this UI.
          </p>
        </CardContent>
      </Card>

      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold">Memberships</h2>
        <DataTable
          columns={[
            { key: "org", label: "Organization" },
            { key: "role", label: "Role" },
            { key: "status", label: "Status" },
            { key: "actions", label: "Actions" },
          ]}
          rows={memberships.map((m) => {
            const org = Array.isArray(m.organizations) ? m.organizations[0] : m.organizations;
            return {
              org: org ? (
                <Link
                  href={`/admin/orgs/${org.id}`}
                  className="underline-offset-2 hover:underline"
                >
                  {org.name}
                </Link>
              ) : (
                m.organization_id
              ),
              role: m.role,
              status: <StatusChip value={m.status} />,
              actions:
                m.status === "active" ? (
                  <form
                    action={setMembershipStatusAction}
                    className="max-w-sm space-y-2 rounded-md border border-border p-3"
                  >
                    <input type="hidden" name="membership_id" value={m.id} />
                    <input type="hidden" name="user_id" value={id} />
                    <input type="hidden" name="status" value="revoked" />
                    <label className="block text-xs font-medium" htmlFor={`reason-${m.id}`}>
                      Reason
                    </label>
                    <Input id={`reason-${m.id}`} name="reason" required minLength={3} />
                    <ConfirmFields idPrefix={`revoke-${m.id}-`} />
                    <Button type="submit" variant="danger" size="sm">
                      Disable membership
                    </Button>
                  </form>
                ) : m.status === "revoked" || m.status === "invited" ? (
                  <form
                    action={setMembershipStatusAction}
                    className="max-w-sm space-y-2 rounded-md border border-border p-3"
                  >
                    <input type="hidden" name="membership_id" value={m.id} />
                    <input type="hidden" name="user_id" value={id} />
                    <input type="hidden" name="status" value="active" />
                    <label className="block text-xs font-medium" htmlFor={`reason-restore-${m.id}`}>
                      Reason
                    </label>
                    <Input id={`reason-restore-${m.id}`} name="reason" required minLength={3} />
                    <ConfirmFields idPrefix={`restore-${m.id}-`} />
                    <Button type="submit" variant="secondary" size="sm">
                      Restore membership
                    </Button>
                  </form>
                ) : (
                  "—"
                ),
            };
          })}
          empty="No memberships."
        />
      </section>

      <Link href="/admin/users" className="text-sm underline-offset-2 hover:underline">
        Back to users
      </Link>
    </div>
  );
}
