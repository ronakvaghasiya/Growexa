import { EmptyState } from "@growexa/ui";
import { PageHeader } from "@/components/gated-panel";
import { listActivationTracking } from "@/lib/adoption/data";
import { requireAdminSession } from "@/lib/session";
import { StatusChip } from "@/components/status-chip";

export default async function ActivationPage() {
  await requireAdminSession("admin:users:read");
  const rows = await listActivationTracking(80);

  const onboarded = rows.filter((r) => r.onboardingCompletedAt).length;
  const welcomed = rows.filter((r) => r.welcomeSeenAt).length;
  const toured = rows.filter(
    (r) => r.tourStatus === "completed" || r.tourStatus === "skipped",
  ).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Activation tracking"
        description="Onboarding and tour completion from persisted adoption progress — never dummy metrics."
      />

      <ul className="grid gap-3 sm:grid-cols-3">
        <li className="rounded-lg border border-border p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Onboarded</p>
          <p className="mt-1 font-display text-2xl font-semibold">{onboarded}</p>
          <p className="text-xs text-ink-muted">of {rows.length} recent profiles</p>
        </li>
        <li className="rounded-lg border border-border p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Welcome seen</p>
          <p className="mt-1 font-display text-2xl font-semibold">{welcomed}</p>
        </li>
        <li className="rounded-lg border border-border p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Tour done/skipped</p>
          <p className="mt-1 font-display text-2xl font-semibold">{toured}</p>
        </li>
      </ul>

      {rows.length === 0 ? (
        <EmptyState
          title="No profiles yet"
          description="Activation rows appear after local seed or real signups. Nothing is fabricated."
        />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-border bg-bg-muted/50 text-xs uppercase tracking-wide text-ink-muted">
              <tr>
                <th className="px-3 py-2 font-medium">User</th>
                <th className="px-3 py-2 font-medium">Org</th>
                <th className="px-3 py-2 font-medium">Onboarding</th>
                <th className="px-3 py-2 font-medium">Welcome</th>
                <th className="px-3 py-2 font-medium">Tour</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.userId} className="border-b border-border last:border-0">
                  <td className="px-3 py-2">
                    <a href={`/admin/users/${row.userId}`} className="font-medium hover:text-brand">
                      {row.displayName ?? row.userId.slice(0, 8)}
                    </a>
                  </td>
                  <td className="px-3 py-2 text-ink-muted">
                    {row.organizationName
                      ? `${row.organizationName}${row.orgType ? ` · ${row.orgType}` : ""}`
                      : "—"}
                  </td>
                  <td className="px-3 py-2">
                    <StatusChip value={row.onboardingCompletedAt ? "complete" : "pending"} />
                  </td>
                  <td className="px-3 py-2">
                    <StatusChip value={row.welcomeSeenAt ? "complete" : "pending"} />
                  </td>
                  <td className="px-3 py-2">
                    <StatusChip
                      value={
                        row.tourStatus === "completed"
                          ? "complete"
                          : row.tourStatus === "skipped"
                            ? "skipped"
                            : row.tourStatus === "in_progress"
                              ? "pending"
                              : "pending"
                      }
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
