"use client";

import * as React from "react";
import { Button, cn } from "@growexa/ui";
import { switchWorkspaceAction } from "@/lib/workspace-actions";
import type { WorkspaceMembership } from "@/lib/workspace";

export function WorkspaceSwitcher({
  memberships,
  activeId,
}: {
  memberships: WorkspaceMembership[];
  activeId: string;
}) {
  const [open, setOpen] = React.useState(false);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const active = memberships.find((m) => m.organizationId === activeId) ?? memberships[0];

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

  if (!active) return null;

  return (
    <div className="relative" ref={rootRef}>
      <Button
        type="button"
        variant="outline"
        size="sm"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="max-w-[220px] justify-between gap-2"
      >
        <span className="truncate">{active.organization.name}</span>
        <span aria-hidden className="text-ink-muted">
          ▾
        </span>
      </Button>
      {open ? (
        <ul
          role="listbox"
          aria-label="Workspaces"
          className="absolute left-0 z-40 mt-1 max-h-80 w-64 overflow-auto rounded-md border border-border bg-bg-elevated py-1 shadow-sm"
        >
          {memberships.map((m) => {
            const selected = m.organizationId === activeId;
            return (
              <li key={m.organizationId} role="option" aria-selected={selected}>
                <form action={switchWorkspaceAction}>
                  <input type="hidden" name="organization_id" value={m.organizationId} />
                  <button
                    type="submit"
                    className={cn(
                      "flex w-full flex-col items-start px-3 py-2 text-left text-sm hover:bg-bg-muted focus-visible:bg-bg-muted",
                      selected && "bg-bg-muted",
                    )}
                    onClick={() => setOpen(false)}
                  >
                    <span className="font-medium text-ink">{m.organization.name}</span>
                    <span className="text-xs capitalize text-ink-muted">
                      {m.organization.orgType} · {m.role}
                    </span>
                  </button>
                </form>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
