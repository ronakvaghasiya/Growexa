import type { Metadata } from "next";
import Link from "next/link";
import { Button, EmptyState, Stack } from "@growexa/ui";
import { listNotifications } from "@/lib/notifications";
import { markAllNotificationsReadAction } from "@/lib/notification-actions";
import { FEATURE_FLAGS } from "@/lib/feature-flags";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const workspace = await requireDashboardWorkspace("/app/notifications");
  const backendOn = FEATURE_FLAGS.notificationsBackend;
  const { items, unreadCount } = await listNotifications({
    userId: workspace.userId,
    organizationId: workspace.active.organizationId,
    limit: 20,
  });

  return (
    <Stack className="gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold">Notifications</h1>
          <p className="mt-1 text-sm text-ink-muted">
            {backendOn
              ? "Only events for your authorized workspace. Mark read is idempotent."
              : "Notification service is not connected in this build."}
          </p>
        </div>
        <form action={markAllNotificationsReadAction}>
          <Button type="submit" variant="outline" size="sm" disabled={unreadCount === 0}>
            Mark all read
          </Button>
        </form>
      </div>

      {items.length === 0 ? (
        <EmptyState
          title="No notifications"
          description="Support replies and system events appear here when they exist — nothing is fabricated."
        />
      ) : (
        <ul className="divide-y divide-border border-y border-border">
          {items.map((n) => (
            <li key={n.id} className="py-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-medium text-ink">
                  {n.readAt ? n.title : <span className="font-semibold">{n.title}</span>}
                </p>
                <time className="text-xs text-ink-muted" dateTime={n.createdAt}>
                  {new Date(n.createdAt).toLocaleString()}
                </time>
              </div>
              <p className="mt-1 text-sm text-ink-muted">{n.body}</p>
              {n.href ? (
                <Link href={n.href} className="mt-2 inline-block text-sm text-brand underline-offset-2 hover:underline">
                  Open
                </Link>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </Stack>
  );
}
