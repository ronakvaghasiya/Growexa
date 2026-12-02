import type { ReactNode } from "react";
import Link from "next/link";
import { Button, cn } from "@growexa/ui";

/** Dense admin filter row — keep operators fast without card chrome. */
export function FilterBar({
  children,
  submitLabel = "Filter",
  className,
  ariaLabel = "Filters",
  clearHref,
}: {
  children: ReactNode;
  submitLabel?: string;
  className?: string;
  ariaLabel?: string;
  /** When set, shows a Clear link back to the unfiltered list. */
  clearHref?: string;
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
      {clearHref ? (
        <Link
          href={clearHref}
          className="pb-1 text-xs text-ink-muted underline-offset-2 hover:text-ink hover:underline"
        >
          Clear
        </Link>
      ) : null}
    </form>
  );
}
