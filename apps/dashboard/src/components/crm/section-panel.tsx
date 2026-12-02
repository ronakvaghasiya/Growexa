import type { ReactNode } from "react";
import { cn } from "@growexa/ui";

/** Graphite Signal panel chrome for CRM detail / import / export surfaces. */
export function SectionPanel({
  title,
  description,
  children,
  className,
  as: Tag = "section",
}: {
  title?: string;
  description?: string;
  children: ReactNode;
  className?: string;
  as?: "section" | "aside" | "div";
}) {
  return (
    <Tag
      className={cn(
        "space-y-3 rounded-md border border-border bg-bg-elevated px-4 py-4",
        className,
      )}
    >
      {title ? (
        <div>
          <h2 className="font-display text-lg font-semibold text-ink">{title}</h2>
          {description ? <p className="mt-1 text-sm text-ink-muted">{description}</p> : null}
        </div>
      ) : null}
      {children}
    </Tag>
  );
}
