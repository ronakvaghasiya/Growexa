"use client";

import Link from "next/link";

export function NotificationBell({ unreadCount }: { unreadCount: number }) {
  return (
    <Link
      href="/app/notifications"
      className="relative inline-flex h-9 items-center justify-center rounded-md px-3 text-sm text-ink hover:bg-bg-muted focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus"
      aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"}
    >
      <span aria-hidden className="font-medium">
        Alerts
      </span>
      {unreadCount > 0 ? (
        <span className="ml-1 inline-flex h-4 min-w-4 items-center justify-center rounded-md bg-brand px-1 text-[10px] font-semibold text-[#F7F6F2]">
          {unreadCount > 9 ? "9+" : unreadCount}
        </span>
      ) : null}
    </Link>
  );
}
