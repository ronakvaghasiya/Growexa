import { AdminAdoptionHost } from "@/components/adoption/admin-adoption-host";
import { AdminShell } from "@/components/admin-shell";
import { loadAdminAdoptionBundle } from "@/lib/adoption/data";
import { requireAdminSession } from "@/lib/session";
import { shouldShowWelcome } from "@growexa/adoption";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAdminSession("admin:access");
  const adoption = await loadAdminAdoptionBundle({
    userId: session.userId,
    navIds: session.nav.map((n) => n.id),
  });
  const showWelcome = adoption.progress
    ? shouldShowWelcome(adoption.progress)
    : true;

  return (
    <AdminShell nav={session.nav} email={session.email} role={session.adminRole}>
      <AdminAdoptionHost
        email={session.email}
        showWelcome={showWelcome}
        items={adoption.items}
        summary={adoption.summary}
        tourSteps={adoption.tourSteps}
        tourStatus={adoption.progress.tourStatus}
        tourStepIndex={adoption.progress.tourStepIndex}
        tourLabel={adoption.tourLabel}
      />
      {children}
    </AdminShell>
  );
}
