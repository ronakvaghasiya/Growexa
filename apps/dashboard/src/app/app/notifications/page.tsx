import type { Metadata } from "next";
import { Button, EmptyState, Stack } from "@growexa/ui";
import { listNotifications } from "@/lib/notifications";
import { markAllNotificationsReadAction } from "@/lib/notification-actions";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const workspace = await requireDashboardWorkspace("/app/notifications");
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
            Only events for your authorized workspace. Delivery is empty until the notification service is connected.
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
          description="Follow-up due, assignment, and system events appear here when the notification service is connected — nothing is fabricated."
        />
      ) : (
        <ul className="divide-y divide-border border-y border-border">
          {items.map((n) => (
            <li key={n.id} className="py-4">
              <p className="font-medium text-ink">{n.title}</p>
              <p className="mt-1 text-sm text-ink-muted">{n.body}</p>
            </li>
          ))}
        </ul>
      )}
    </Stack>
  );
}
