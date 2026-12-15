"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Badge, cn } from "@growexa/ui";
import { groupNavBySection, type VisibleNavItem } from "@/lib/nav";

export function SidebarNav({
  items,
  onNavigate,
  collapsed = false,
}: {
  items: VisibleNavItem[];
  onNavigate?: () => void;
  collapsed?: boolean;
}) {
  const pathname = usePathname();
  const groups = groupNavBySection(items);

  return (
    <nav aria-label="Dashboard" className="flex flex-1 flex-col gap-4 overflow-y-auto pb-2">
      {groups.map((group) => (
        <div key={group.section}>
          {!collapsed ? (
            <p className="mb-1 px-3 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              {group.label}
            </p>
          ) : (
            <span className="sr-only">{group.label}</span>
          )}
          <div className="flex flex-col gap-0.5">
            {group.items.map((item) => {
              const active =
                item.href === "/app" || item.href === "/app/creator" || item.href === "/app/brand"
                  ? pathname === item.href
                  : pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  title={collapsed ? item.label : undefined}
                  data-tour={`nav-${item.id}`}
                  className={cn(
                    "relative flex h-9 items-center gap-2 rounded-md px-3 text-sm font-medium transition-colors",
                    "focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus",
                    active
                      ? "bg-bg-elevated text-ink before:absolute before:inset-y-1.5 before:left-0 before:w-0.5 before:rounded-full before:bg-brand"
                      : "text-ink-muted hover:bg-bg-elevated/70 hover:text-ink",
                    collapsed && "justify-center px-2",
                  )}
                >
                  <span className={cn("truncate", collapsed && "sr-only")}>{item.label}</span>
                  {item.locked ? (
                    <Badge variant="warning" className={cn("shrink-0 text-[10px]", collapsed && "sr-only")}>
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
