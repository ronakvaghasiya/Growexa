import { Badge, Card, CardContent, CardHeader, CardTitle } from "@growexa/ui";
import { PageHeader } from "@/components/gated-panel";
import { PLATFORM_ADMIN_ROLES, adminPermissionsFor } from "@growexa/auth";
import { requireAdminSession } from "@/lib/session";

export default async function AdminRolesPage() {
  await requireAdminSession("admin:roles:manage");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Roles & permissions"
        description="Least-privilege admin roles. Default deny. Server checks every privileged action. No self-escalation — platform_admins rows are operator-provisioned only."
      />
      <div className="grid gap-4 lg:grid-cols-2">
        {PLATFORM_ADMIN_ROLES.map((role) => {
          const perms = adminPermissionsFor(role, "aal2");
          return (
            <Card key={role}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  {role}
                  <Badge>{perms.length} perms</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="columns-1 gap-2 text-sm text-ink-muted sm:columns-2">
                  {perms.map((p) => (
                    <li key={p} className="font-mono text-xs">
                      {p}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          );
        })}
      </div>
      <p className="text-sm text-ink-muted">
        MFA AAL2 is required for all admin permissions. Role assignment UI intentionally omits self-service promotion;
        use operator SQL / service role outside this app.
      </p>
    </div>
  );
}
