import type { ReactNode } from "react";
import { cn } from "@growexa/ui";

function panelHeadingId(title: string) {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return `panel-${slug || "section"}`;
}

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
  const headingId = title ? panelHeadingId(title) : undefined;

  return (
    <Tag
      className={cn(
        "space-y-3 rounded-md border border-border bg-bg-elevated px-4 py-4",
        className,
      )}
      aria-labelledby={headingId}
    >
      {title ? (
        <div>
          <h2 id={headingId} className="font-display text-lg font-semibold text-ink">
            {title}
          </h2>
          {description ? <p className="mt-1 text-sm text-ink-muted">{description}</p> : null}
        </div>
      ) : null}
      {children}
    </Tag>
  );
}
