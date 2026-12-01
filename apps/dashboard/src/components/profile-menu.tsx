"use client";

import * as React from "react";
import Link from "next/link";
import { Button, cn } from "@growexa/ui";
import { logoutAction } from "@/lib/auth-actions";

export function ProfileMenu({
  displayName,
  email,
}: {
  displayName: string | null;
  email: string | null;
}) {
  const [open, setOpen] = React.useState(false);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const label = displayName || email || "Account";
  const initial = label.slice(0, 1).toUpperCase();

  React.useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    function onClick(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, []);

  return (
    <div className="relative" ref={rootRef}>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="gap-2"
      >
        <span
          className="flex h-8 w-8 items-center justify-center rounded-md bg-bg-muted text-sm font-semibold"
          aria-hidden
        >
          {initial}
        </span>
        <span className="hidden max-w-[140px] truncate sm:inline">{label}</span>
      </Button>
      {open ? (
        <div
          role="menu"
          className="absolute right-0 z-40 mt-1 w-56 rounded-md border border-border bg-bg-elevated py-1 shadow-sm"
        >
          <div className="border-b border-border px-3 py-2">
            <p className="truncate text-sm font-medium text-ink">{label}</p>
            {email ? <p className="truncate text-xs text-ink-muted">{email}</p> : null}
          </div>
          <Link
            role="menuitem"
            href="/app/settings/profile"
            className={cn("block px-3 py-2 text-sm text-ink hover:bg-bg-muted")}
            onClick={() => setOpen(false)}
          >
            Profile settings
          </Link>
          <Link
            role="menuitem"
            href="/app/settings/subscription"
            className={cn("block px-3 py-2 text-sm text-ink hover:bg-bg-muted")}
            onClick={() => setOpen(false)}
          >
            Subscription
          </Link>
          <Link
            role="menuitem"
            href="/app/settings/connected-accounts"
            className={cn("block px-3 py-2 text-sm text-ink hover:bg-bg-muted")}
            onClick={() => setOpen(false)}
          >
            Connected accounts
          </Link>
          <form action={logoutAction}>
            <button
              role="menuitem"
              type="submit"
              className="w-full px-3 py-2 text-left text-sm text-danger hover:bg-bg-muted"
            >
              Log out
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}
