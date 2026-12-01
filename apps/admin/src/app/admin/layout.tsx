import { AdminShell } from "@/components/admin-shell";
import { requireAdminSession } from "@/lib/session";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAdminSession("admin:access");

  return (
    <AdminShell nav={session.nav} email={session.email} role={session.adminRole}>
      {children}
    </AdminShell>
  );
}
