"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Badge, BrandMark, Button, cn } from "@growexa/ui";
import type { VisibleAdminNavItem } from "@/lib/nav";
import { adminLogoutAction } from "@/lib/auth-actions";

const SECTION_LABELS: Record<VisibleAdminNavItem["section"], string> = {
  core: "Core",
  ops: "Operations",
  commerce: "Commerce",
  system: "System",
};

export function AdminShell({
  nav,
  email,
  role,
  children,
}: {
  nav: VisibleAdminNavItem[];
  email: string | null;
  role: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [collapsed, setCollapsed] = React.useState(false);
  const drawerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  React.useEffect(() => {
    if (!mobileOpen) return;
    const focusable = drawerRef.current?.querySelector<HTMLElement>(
      'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    focusable?.focus();
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setMobileOpen(false);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  const sections = (["core", "ops", "commerce", "system"] as const)
    .map((section) => ({
      section,
      items: nav.filter((n) => n.section === section),
    }))
    .filter((s) => s.items.length > 0);

  function NavList({ onNavigate, compact = false }: { onNavigate?: () => void; compact?: boolean }) {
    return (
      <nav aria-label="Admin" className="flex flex-col gap-4">
        {sections.map(({ section, items }) => (
          <div key={section}>
            {!compact ? (
              <p className="mb-1 px-3 text-xs font-medium uppercase tracking-wide text-ink-muted">
                {SECTION_LABELS[section]}
              </p>
            ) : null}
            <div className="flex flex-col gap-1">
              {items.map((item) => {
                const active =
                  item.href === "/admin"
                    ? pathname === "/admin"
                    : pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    title={compact ? item.label : undefined}
                    data-tour={`nav-${item.id}`}
                    className={cn(
                      "flex h-10 items-center gap-2 rounded-md px-3 text-sm font-medium transition-colors",
                      "focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus",
                      active ? "bg-bg-elevated text-ink" : "text-ink-muted hover:bg-bg-elevated/70 hover:text-ink",
                      compact && "justify-center px-2",
                    )}
                  >
                    <span className={cn("truncate", compact && "sr-only")}>{item.label}</span>
                    {item.locked ? (
                      <Badge variant="warning" className={cn(compact && "sr-only")}>
                        Gated
                      </Badge>
                    ) : null}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
    );
  }

  return (
    <div className="min-h-screen bg-bg text-ink">
      <div className="flex min-h-screen">
        <aside
          data-tour="admin-sidebar"
          className={cn(
            "sticky top-0 hidden h-screen shrink-0 flex-col border-r border-border bg-bg-muted/90 p-3 lg:flex",
            collapsed ? "w-[72px]" : "w-64",
          )}
        >
          <div className="mb-4 flex items-center justify-between gap-2 px-1">
            <Link
              href="/admin"
              className={cn(
                "inline-flex items-center gap-2 rounded-md focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus",
                collapsed && "justify-center",
              )}
              aria-label="Growexa Admin"
            >
              <BrandMark className={collapsed ? "h-7 w-7" : "h-8 w-8"} />
              <span
                className={cn(
                  "font-display text-lg font-semibold tracking-tight text-brand",
                  collapsed && "sr-only",
                )}
              >
                Growexa Admin
              </span>
            </Link>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-pressed={collapsed}
              onClick={() => setCollapsed((v) => !v)}
              className="h-8 px-2"
            >
              {collapsed ? "»" : "«"}
            </Button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <NavList compact={collapsed} />
          </div>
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
              className="absolute inset-y-0 left-0 flex w-[min(100%,20rem)] flex-col bg-bg-muted p-4 shadow-sm"
            >
              <div className="mb-4 flex items-center justify-between">
                <p className="inline-flex items-center gap-2 font-display text-lg font-semibold">
                  <BrandMark className="h-7 w-7" />
                  Growexa Admin
                </p>
                <Button type="button" variant="ghost" size="sm" onClick={() => setMobileOpen(false)}>
                  Close
                </Button>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto">
                <NavList onNavigate={() => setMobileOpen(false)} />
              </div>
            </div>
          </div>
        ) : null}

        <div className="flex min-w-0 flex-1 flex-col">
          <header
            data-tour="admin-header"
            className="flex items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-6"
          >
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="lg:hidden"
                aria-label="Open navigation"
                onClick={() => setMobileOpen(true)}
              >
                Menu
              </Button>
              <div>
                <p className="text-sm font-medium text-ink">Privileged ops</p>
                <p className="text-xs text-ink-muted">
                  {email ?? "unknown"} · {role} · MFA AAL2
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/admin/help"
                data-tour="admin-help"
                className="rounded-md px-2 py-1.5 text-sm text-ink-muted hover:bg-bg-elevated hover:text-ink"
              >
                Help
              </Link>
              <form action={adminLogoutAction}>
                <Button type="submit" variant="secondary" size="sm">
                  Log out
                </Button>
              </form>
            </div>
          </header>
          <main id="main" className="mx-auto w-full max-w-[1200px] flex-1 p-4 sm:p-6">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
