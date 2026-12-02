import type { ReactNode } from "react";
import { cn } from "@growexa/ui";

/** Dense filter chrome for CRM list surfaces — keep advanced controls simple. */
export function FilterToolbar({
  children,
  className,
  ariaLabel = "Filters",
}: {
  children: ReactNode;
  className?: string;
  ariaLabel?: string;
}) {
  return (
    <form
      method="get"
      aria-label={ariaLabel}
      className={cn(
        "flex flex-wrap items-end gap-2 rounded-md border border-border bg-bg-elevated/80 px-3 py-3",
        className,
      )}
    >
      {children}
    </form>
  );
}

export function FilterField({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("grid min-w-[10rem] flex-1 gap-1 text-sm", className)}>
      <span className="text-xs font-medium uppercase tracking-wide text-ink-muted">{label}</span>
      {children}
    </label>
  );
}
