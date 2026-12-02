import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Button, EmptyState, Input } from "@growexa/ui";
import { ErrorBanner, PageHeader } from "@/components/crm/page-header";
import { bucketFollowUps, deriveFollowUpStatus } from "@/lib/crm/follow-ups";
import {
  cancelFollowUpAction,
  completeFollowUpAction,
  rescheduleFollowUpAction,
} from "@/lib/crm/leads-actions";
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
  const cancelled = params.cancelled === "1" || params.cancelled === "true";
  const rescheduled = params.rescheduled === "1" || params.rescheduled === "true";
  const completed = params.completed === "1" || params.completed === "true";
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
    tone,
  }: {
    title: string;
    items: typeof normalized;
    tone: "danger" | "warning" | "muted";
  }) {
    if (items.length === 0) return null;
    return (
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <h2 className="font-display text-lg font-semibold">{title}</h2>
          <Badge variant={tone}>{items.length}</Badge>
        </div>
        <ul className="divide-y divide-border overflow-hidden rounded-md border border-border bg-bg-elevated">
          {items.map((row) => (
            <li key={row.id} className="space-y-3 px-3 py-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <Link
                    href={`/app/leads/${row.lead_id}`}
                    className="text-sm font-medium underline-offset-2 hover:underline"
                  >
                    {row.title}
                  </Link>
                  <p className="text-xs text-ink-muted">
                    Due {new Date(row.due_at).toLocaleString()} · {row.status}
                    {row.timezone ? ` · ${row.timezone}` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <form action={completeFollowUpAction}>
                    <input type="hidden" name="follow_up_id" value={row.id} />
                    <input type="hidden" name="return_to" value="/app/follow-ups" />
                    <Button type="submit" size="sm" variant="secondary">
                      Complete
                    </Button>
                  </form>
                  <form action={cancelFollowUpAction}>
                    <input type="hidden" name="follow_up_id" value={row.id} />
                    <input type="hidden" name="return_to" value="/app/follow-ups" />
                    <Button type="submit" size="sm" variant="outline">
                      Cancel
                    </Button>
                  </form>
                </div>
              </div>
              <form action={rescheduleFollowUpAction} className="flex flex-wrap items-end gap-2">
                <input type="hidden" name="follow_up_id" value={row.id} />
                <input type="hidden" name="return_to" value="/app/follow-ups" />
                <label className="grid gap-1 text-xs" htmlFor={`due-${row.id}`}>
                  <span className="font-medium text-ink-muted">Reschedule</span>
                  <Input
                    id={`due-${row.id}`}
                    name="due_at"
                    type="datetime-local"
                    required
                    className="h-9"
                    aria-label={`Reschedule ${row.title}`}
                  />
                </label>
                <Button type="submit" size="sm" variant="outline">
                  Save date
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
        description="Overdue, due today, and upcoming — complete, cancel, or reschedule. Reminder keys stay idempotent."
        actions={
          <Link href="/app/leads">
            <Button size="sm" variant="outline">
              Open leads
            </Button>
          </Link>
        }
      />
      <ErrorBanner code={error} />
      {completed ? (
        <p className="text-sm text-success" role="status">
          Follow-up marked complete.
        </p>
      ) : null}
      {cancelled ? (
        <p className="text-sm text-success" role="status">
          Follow-up cancelled.
        </p>
      ) : null}
      {rescheduled ? (
        <p className="text-sm text-success" role="status">
          Follow-up rescheduled.
        </p>
      ) : null}

      {!available ? (
        <EmptyState
          title="Follow-ups unavailable"
          description="Database unconfigured or query failed."
        />
      ) : empty ? (
        <EmptyState title="You’re caught up" description="No pending follow-ups in this workspace." />
      ) : (
        <>
          <Section title="Overdue" items={overdue} tone="danger" />
          <Section title="Due today" items={dueToday} tone="warning" />
          <Section title="Upcoming" items={upcoming} tone="muted" />
        </>
      )}
    </div>
  );
}
