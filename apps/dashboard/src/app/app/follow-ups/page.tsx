import type { Metadata } from "next";
import Link from "next/link";
import { Button, EmptyState } from "@growexa/ui";
import { ErrorBanner, PageHeader } from "@/components/crm/page-header";
import { bucketFollowUps, deriveFollowUpStatus } from "@/lib/crm/follow-ups";
import { completeFollowUpAction } from "@/lib/crm/leads-actions";
import { listFollowUps } from "@/lib/crm/leads-data";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Follow-ups" };

export default async function FollowUpsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const workspace = await requireDashboardWorkspace("/app/follow-ups");
  const params = await searchParams;
  const error = typeof params.error === "string" ? params.error : null;
  const { rows, available } = await listFollowUps(workspace.active.organizationId);

  const normalized = rows.map((row) => ({
    ...row,
    status: deriveFollowUpStatus({ status: row.status, dueAt: row.due_at }),
  }));
  const { overdue, dueToday, upcoming } = bucketFollowUps(normalized);
  const empty = overdue.length + dueToday.length + upcoming.length === 0;

  function Section({
    title,
    items,
  }: {
    title: string;
    items: typeof normalized;
  }) {
    if (items.length === 0) return null;
    return (
      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold">{title}</h2>
        <ul className="divide-y divide-border border-y border-border">
          {items.map((row) => (
            <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <Link
                  href={`/app/leads/${row.lead_id}`}
                  className="text-sm font-medium underline-offset-2 hover:underline"
                >
                  {row.title}
                </Link>
                <p className="text-xs text-ink-muted">
                  Due {new Date(row.due_at).toLocaleString()} · {row.status}
                </p>
              </div>
              <form action={completeFollowUpAction}>
                <input type="hidden" name="follow_up_id" value={row.id} />
                <input type="hidden" name="return_to" value="/app/follow-ups" />
                <Button type="submit" size="sm" variant="secondary">
                  Complete
                </Button>
              </form>
            </li>
          ))}
        </ul>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Follow-ups"
        description="Due today, overdue, and upcoming — idempotent reminder keys prevent duplicates."
      />
      <ErrorBanner code={error} />

      {!available ? (
        <EmptyState
          title="Follow-ups unavailable"
          description="Supabase unconfigured or query failed."
        />
      ) : empty ? (
        <EmptyState title="You’re caught up" description="No pending follow-ups in this workspace." />
      ) : (
        <>
          <Section title="Overdue" items={overdue} />
          <Section title="Due today" items={dueToday} />
          <Section title="Upcoming" items={upcoming} />
        </>
      )}
    </div>
  );
}
