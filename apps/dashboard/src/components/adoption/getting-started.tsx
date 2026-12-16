"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ChecklistItemState, TourStepDef, TourStatus } from "@growexa/adoption";
import { Button, cn } from "@growexa/ui";
import { dismissChecklistAction } from "@/lib/adoption/actions";
import { TourControls } from "./tour-runner";

function isHomePath(pathname: string): boolean {
  return (
    pathname === "/app" ||
    pathname === "/app/" ||
    pathname === "/app/creator" ||
    pathname === "/app/brand" ||
    pathname === "/app/agency/dashboard"
  );
}

export function GettingStartedPanel({
  items,
  summary,
  dismissed,
  tourSteps,
  tourStatus,
  tourStepIndex,
  tourLabel,
  autoStartTour = false,
  onAutoStartConsumed,
}: {
  items: ChecklistItemState[];
  summary: { total: number; complete: number; percent: number };
  dismissed: boolean;
  tourSteps: TourStepDef[];
  tourStatus: TourStatus;
  tourStepIndex: number;
  tourLabel: string;
  autoStartTour?: boolean;
  onAutoStartConsumed?: () => void;
}) {
  const pathname = usePathname() || "/app";
  const [hidden, setHidden] = React.useState(dismissed);
  /** Collapsed by default on deep pages so checklist never intercepts primary actions. */
  const [expanded, setExpanded] = React.useState(() => isHomePath(pathname));

  React.useEffect(() => {
    setExpanded(isHomePath(pathname));
  }, [pathname]);

  if (hidden || items.length === 0) return null;

  return (
    <section
      data-tour="checklist"
      className="relative z-0 mb-6 rounded-xl border border-border bg-bg-muted/40 p-4 sm:p-5"
      aria-labelledby="gx-getting-started"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h2 id="gx-getting-started" className="font-display text-lg font-semibold text-ink">
            Getting started
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            {summary.complete} of {summary.total} complete ({summary.percent}%). Items unlock from
            real workspace actions only.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-expanded={expanded}
            onClick={() => setExpanded((v) => !v)}
          >
            {expanded ? "Collapse" : "Expand"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              void dismissChecklistAction().then(() => setHidden(true));
            }}
          >
            Dismiss
          </Button>
        </div>
      </div>

      <div
        className="mt-3 h-2 overflow-hidden rounded-full bg-border"
        role="progressbar"
        aria-valuenow={summary.percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Getting started progress"
      >
        <div
          className={cn(
            "h-full rounded-full bg-brand transition-[width] duration-500 motion-reduce:transition-none",
          )}
          style={{ width: `${summary.percent}%` }}
        />
      </div>

      {expanded ? (
        <>
          <ul className="mt-4 space-y-2">
            {items.map((item) => (
              <li key={item.id} className="flex items-start gap-3 text-sm">
                <span
                  className={cn(
                    "mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[11px]",
                    item.complete
                      ? "border-brand bg-brand text-white"
                      : "border-border bg-bg-elevated text-ink-muted",
                  )}
                  aria-hidden
                >
                  {item.complete ? "✓" : ""}
                </span>
                <div className="min-w-0 flex-1">
                  <Link
                    href={item.href}
                    className={cn(
                      "font-medium focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus",
                      item.complete ? "text-ink-muted line-through" : "text-ink hover:text-brand",
                    )}
                  >
                    {item.title}
                  </Link>
                  <p className="text-ink-muted">
                    {item.description}
                    {item.evidenceUnavailable ? " · Evidence unavailable" : ""}
                  </p>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-4 border-t border-border pt-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-muted">
              {tourLabel}
            </p>
            <TourControls
              steps={tourSteps}
              initialStatus={tourStatus}
              initialStepIndex={tourStepIndex}
              tourLabel={tourLabel}
              autoStart={autoStartTour}
              onAutoStartConsumed={onAutoStartConsumed}
            />
          </div>
        </>
      ) : null}
    </section>
  );
}
