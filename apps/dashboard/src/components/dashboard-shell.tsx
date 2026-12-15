"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandMark, Button, cn } from "@growexa/ui";
import { SidebarNav } from "./sidebar-nav";
import { DashboardHeader } from "./dashboard-header";
import type { VisibleNavItem } from "@/lib/nav";
import type { WorkspaceMembership } from "@/lib/workspace";
import type { Crumb } from "./breadcrumbs";

const COLLAPSE_KEY = "growexa.dashboard.sidebarCollapsed";

function crumbsForPath(pathname: string): Crumb[] {
  const parts = pathname.split("/").filter(Boolean);
  const items: Crumb[] = [{ label: "App", href: "/app" }];
  let acc = "";
  for (const part of parts.slice(1)) {
    acc += `/${part}`;
    const label = part
      .split("-")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");
    items.push({ label, href: `/app${acc}` });
  }
  if (items.length === 1 && pathname === "/app") {
    items.push({ label: "Overview" });
  }
  return items;
}

export function DashboardShell({
  nav,
  memberships,
  activeId,
  workspaceName,
  displayName,
  email,
  unreadCount,
  children,
}: {
  nav: VisibleNavItem[];
  memberships: WorkspaceMembership[];
  activeId: string;
  workspaceName: string;
  displayName: string | null;
  email: string | null;
  unreadCount: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [collapsed, setCollapsed] = React.useState(false);
  const drawerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    try {
      const stored = window.localStorage.getItem(COLLAPSE_KEY);
      if (stored === "1") setCollapsed(true);
    } catch {
      /* ignore storage errors */
    }
  }, []);

  React.useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  React.useEffect(() => {
    if (!mobileOpen) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const focusable = drawerRef.current?.querySelector<HTMLElement>(
      'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    focusable?.focus();

    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setMobileOpen(false);
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      previouslyFocused?.focus();
    };
  }, [mobileOpen]);

  function toggleCollapsed() {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(COLLAPSE_KEY, next ? "1" : "0");
      } catch {
        /* ignore */
      }
      return next;
    });
  }

  const breadcrumbs = crumbsForPath(pathname);

  return (
    <div className="min-h-screen bg-bg text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-[100] focus:rounded-md focus:bg-bg-elevated focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-ink focus:outline focus:outline-3 focus:outline-offset-2 focus:outline-focus"
      >
        Skip to main content
      </a>
      <div className="flex min-h-screen">
        <aside
          data-tour="sidebar"
          className={cn(
            "sticky top-0 hidden h-screen shrink-0 flex-col border-r border-border bg-bg-muted/90 p-3 lg:flex",
            collapsed ? "w-[72px]" : "w-60",
          )}
          aria-label="Primary"
        >
          <div className="mb-3 flex items-center justify-between gap-2 px-1">
            <Link
              href="/app"
              className={cn(
                "inline-flex items-center gap-2 rounded-md focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus",
                collapsed && "justify-center",
              )}
              aria-label="Growexa"
            >
              <BrandMark className={collapsed ? "h-7 w-7" : "h-8 w-8"} />
              <span
                className={cn(
                  "font-display text-lg font-semibold tracking-tight text-brand",
                  collapsed && "sr-only",
                )}
              >
                Growexa
              </span>
            </Link>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-pressed={collapsed}
              onClick={toggleCollapsed}
              className="h-8 px-2"
            >
              {collapsed ? "»" : "«"}
            </Button>
          </div>
          <SidebarNav items={nav} collapsed={collapsed} />
          {!collapsed ? (
            <p className="mt-auto border-t border-border pt-3 text-[11px] leading-snug text-ink-muted">
              Modules marked Gated stay unavailable until provider approval — no fabricated metrics.
            </p>
          ) : null}
        </aside>

        {mobileOpen ? (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
            <button
              type="button"
              className="absolute inset-0 bg-ink/40"
              aria-label="Close navigation"
              onClick={() => setMobileOpen(false)}
            />
            <div
              ref={drawerRef}
              className="absolute inset-y-0 left-0 flex w-[min(100%,20rem)] flex-col overflow-y-auto bg-bg-muted p-4 shadow-sm"
            >
              <div className="mb-4 flex shrink-0 items-center justify-between">
                <p className="inline-flex items-center gap-2 font-display text-lg font-semibold">
                  <BrandMark className="h-7 w-7" />
                  Growexa
                </p>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label="Close navigation"
                  onClick={() => setMobileOpen(false)}
                >
                  Close
                </Button>
              </div>
              <SidebarNav items={nav} onNavigate={() => setMobileOpen(false)} />
            </div>
          </div>
        ) : null}

        <div className="flex min-w-0 flex-1 flex-col">
          <DashboardHeader
            workspaceName={workspaceName}
            memberships={memberships}
            activeId={activeId}
            displayName={displayName}
            email={email}
            unreadCount={unreadCount}
            breadcrumbs={breadcrumbs}
            onOpenNav={() => setMobileOpen(true)}
          />
          <main
            id="main"
            tabIndex={-1}
            className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-4 sm:px-6 sm:py-5 lg:px-8"
          >
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
