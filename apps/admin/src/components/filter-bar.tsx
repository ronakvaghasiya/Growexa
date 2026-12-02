import type { ReactNode } from "react";
import { Button, cn } from "@growexa/ui";

/** Dense admin filter row — keep operators fast without card chrome. */
export function FilterBar({
  children,
  submitLabel = "Filter",
  className,
  ariaLabel = "Filters",
}: {
  children: ReactNode;
  submitLabel?: string;
  className?: string;
  ariaLabel?: string;
}) {
  return (
    <form
      method="get"
      aria-label={ariaLabel}
      className={cn(
        "mb-4 flex flex-wrap items-end gap-2 rounded-md border border-border bg-bg-elevated px-3 py-2.5",
        className,
      )}
    >
      {children}
      <Button type="submit" size="sm" className="shrink-0">
        {submitLabel}
      </Button>
    </form>
  );
}
