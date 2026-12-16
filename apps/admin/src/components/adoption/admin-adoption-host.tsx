"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import type { ChecklistItemState, TourStepDef, TourStatus } from "@growexa/adoption";
import { BrandMark, Button, cn } from "@growexa/ui";
import {
  markAdminWelcomeSeenAction,
  recordAdminVisitFlagsAction,
} from "@/lib/adoption/actions";
import { AdminTourControls } from "./admin-tour-runner";

export function AdminAdoptionHost({
  email,
  showWelcome,
  items,
  summary,
  tourSteps,
  tourStatus,
  tourStepIndex,
  tourLabel,
}: {
  email: string | null;
  showWelcome: boolean;
  items: ChecklistItemState[];
  summary: { total: number; complete: number; percent: number };
  tourSteps: TourStepDef[];
  tourStatus: TourStatus;
  tourStepIndex: number;
  tourLabel: string;
}) {
  const pathname = usePathname() || "/admin";
  const onHome = pathname === "/admin" || pathname === "/admin/";
  const [welcomeOpen, setWelcomeOpen] = React.useState(showWelcome);
  const [pendingTour, setPendingTour] = React.useState(false);
  const [checklistHidden, setChecklistHidden] = React.useState(false);
  /** Collapsed off-home so checklist never intercepts privileged page actions. */
  const [expanded, setExpanded] = React.useState(onHome);

  React.useEffect(() => {
    setExpanded(pathname === "/admin" || pathname === "/admin/");
  }, [pathname]);

  React.useEffect(() => {
    const flags: Record<string, boolean> = {};
    if (pathname.startsWith("/admin/users")) flags.adminUsers = true;
    if (pathname.startsWith("/admin/orgs")) flags.adminOrgs = true;
    if (pathname.startsWith("/admin/settings")) flags.providerChecklist = true;
    if (pathname.startsWith("/admin/help")) flags.help = true;
    if (Object.keys(flags).length) void recordAdminVisitFlagsAction(flags);
  }, [pathname]);

  async function dismissWelcome(startTour: boolean) {
    await markAdminWelcomeSeenAction();
    setWelcomeOpen(false);
    if (startTour) setPendingTour(true);
  }

  return (
    <>
      {welcomeOpen ? (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
          <button
            type="button"
            className="absolute inset-0 bg-ink/45"
            aria-label="Dismiss"
            onClick={() => void dismissWelcome(false)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-welcome-title"
            className="relative z-[81] w-full max-w-md rounded-xl border border-border bg-bg-elevated p-6 shadow-lg"
          >
            <div className="mb-3 flex items-center gap-2">
              <BrandMark className="h-8 w-8" />
              <span className="font-display text-lg font-semibold">Growexa Admin</span>
            </div>
            <h2 id="admin-welcome-title" className="font-display text-xl font-semibold">
              Welcome, operator
            </h2>
            <p className="mt-2 text-sm text-ink-muted">
              Signed in as {email ?? "admin"}. Take the Super Admin tour or continue to the control
              plane. Gated modules stay labeled Unavailable.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button type="button" onClick={() => void dismissWelcome(true)}>
                Start admin tour
              </Button>
              <Button type="button" variant="outline" onClick={() => void dismissWelcome(false)}>
                Continue
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {!checklistHidden && items.length > 0 ? (
        <section
          data-tour="checklist"
          className="relative z-0 mb-4 rounded-lg border border-border bg-bg-muted/30 p-4"
          aria-labelledby="admin-getting-started"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 id="admin-getting-started" className="font-display text-base font-semibold">
                Operator getting started
              </h2>
              <p className="text-xs text-ink-muted">
                {summary.complete}/{summary.total} · real activation actions only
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
                onClick={() => setChecklistHidden(true)}
              >
                Dismiss
              </Button>
            </div>
          </div>
          {expanded ? (
            <>
              <div
                className="mt-2 h-1.5 overflow-hidden rounded-full bg-border"
                role="progressbar"
                aria-valuenow={summary.percent}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className={cn(
                    "h-full bg-brand transition-[width] duration-500 motion-reduce:transition-none",
                  )}
                  style={{ width: `${summary.percent}%` }}
                />
              </div>
              <ul className="mt-3 grid gap-1 text-sm sm:grid-cols-2">
                {items.map((item) => (
                  <li key={item.id} className="flex gap-2">
                    <span aria-hidden>{item.complete ? "✓" : "○"}</span>
                    <a href={item.href} className="hover:text-brand">
                      {item.title}
                    </a>
                  </li>
                ))}
              </ul>
              <div className="mt-3 border-t border-border pt-3">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-muted">
                  {tourLabel}
                </p>
                <AdminTourControls
                  steps={tourSteps}
                  initialStatus={tourStatus}
                  initialStepIndex={tourStepIndex}
                  tourLabel={tourLabel}
                  autoStart={pendingTour}
                  onAutoStartConsumed={() => setPendingTour(false)}
                />
              </div>
            </>
          ) : null}
        </section>
      ) : null}
    </>
  );
}
