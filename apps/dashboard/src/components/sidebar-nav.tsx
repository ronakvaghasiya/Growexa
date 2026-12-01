"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Badge, cn } from "@growexa/ui";
import type { VisibleNavItem } from "@/lib/nav";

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

  return (
    <nav aria-label="Dashboard" className="flex flex-col gap-1">
      {items.map((item) => {
        const active =
          item.href === "/app"
            ? pathname === "/app"
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.id}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            title={collapsed ? item.label : undefined}
            className={cn(
              "flex h-10 items-center gap-2 rounded-md px-3 text-sm font-medium transition-colors",
              "focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus",
              active ? "bg-bg-elevated text-ink" : "text-ink-muted hover:bg-bg-elevated/70 hover:text-ink",
              collapsed && "justify-center px-2",
            )}
          >
            <span className={cn("truncate", collapsed && "sr-only")}>{item.label}</span>
            {item.locked ? (
              <Badge variant="warning" className={cn(collapsed && "sr-only")}>
                Soon
              </Badge>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
