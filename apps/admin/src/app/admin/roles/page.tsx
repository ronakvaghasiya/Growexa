import { Badge } from "@growexa/ui";
import { DataTable } from "@/components/data-table";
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
      <DataTable
        columns={[
          { key: "role", label: "Role" },
          { key: "count", label: "Permissions" },
          { key: "sample", label: "Sample grants", className: "hidden md:table-cell" },
        ]}
        rows={PLATFORM_ADMIN_ROLES.map((role) => {
          const perms = adminPermissionsFor(role, "aal2");
          return {
            role: <span className="font-mono text-xs font-medium">{role}</span>,
            count: <Badge variant="muted">{perms.length}</Badge>,
            sample: (
              <span className="font-mono text-xs text-ink-muted">
                {perms.slice(0, 4).join(", ")}
                {perms.length > 4 ? ` +${perms.length - 4}` : ""}
              </span>
            ),
          };
        })}
        empty="No roles configured."
      />
      <p className="text-sm text-ink-muted">
        MFA AAL2 is required for all admin permissions. Role assignment UI intentionally omits
        self-service promotion; use operator SQL / service role outside this app.
      </p>
    </div>
  );
}
