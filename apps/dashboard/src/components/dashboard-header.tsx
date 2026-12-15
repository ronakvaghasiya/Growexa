"use client";

import { Button } from "@growexa/ui";
import { Breadcrumbs, type Crumb } from "./breadcrumbs";
import { WorkspaceSwitcher } from "./workspace-switcher";
import { ProfileMenu } from "./profile-menu";
import { NotificationBell } from "./notification-bell";
import { ThemeToggle } from "./theme-toggle";
import type { WorkspaceMembership } from "@/lib/workspace";

export function DashboardHeader({
  workspaceName,
  memberships,
  activeId,
  displayName,
  email,
  unreadCount,
  breadcrumbs,
  onOpenNav,
}: {
  workspaceName: string;
  memberships: WorkspaceMembership[];
  activeId: string;
  displayName: string | null;
  email: string | null;
  unreadCount: number;
  breadcrumbs: Crumb[];
  onOpenNav: () => void;
}) {
  return (
    <header
      data-tour="header"
      className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-bg/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-bg/80 sm:px-6"
    >
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="lg:hidden"
        aria-label="Open navigation"
        onClick={onOpenNav}
      >
        Menu
      </Button>
      <div className="min-w-0 flex-1 flex-col justify-center gap-0.5">
        <p className="truncate text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
          {workspaceName}
        </p>
        <Breadcrumbs items={breadcrumbs} />
      </div>
      <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
        {memberships.length > 1 ? (
          <WorkspaceSwitcher memberships={memberships} activeId={activeId} />
        ) : (
          <span className="hidden max-w-[160px] truncate text-sm text-ink-muted xl:inline">
            {workspaceName}
          </span>
        )}
        <a
          href="/app/help"
          data-tour="help"
          className="hidden rounded-md px-2 py-1.5 text-sm font-medium text-ink-muted hover:bg-bg-elevated hover:text-ink focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus sm:inline"
        >
          Help
        </a>
        <ThemeToggle />
        <NotificationBell unreadCount={unreadCount} />
        <ProfileMenu displayName={displayName} email={email} />
      </div>
    </header>
  );
}
