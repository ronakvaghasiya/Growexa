"use client";

import * as React from "react";
import type { TourStepDef, TourStatus } from "@growexa/adoption";
import { Button } from "@growexa/ui";
import { updateTourProgressAction } from "@/lib/adoption/actions";

type DriverInstance = {
  drive: (index?: number) => void;
  destroy: () => void;
  getActiveIndex: () => number | undefined;
};

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return true;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function TourControls({
  steps,
  initialStatus,
  initialStepIndex,
  tourLabel,
  autoStart = false,
  onAutoStartConsumed,
}: {
  steps: TourStepDef[];
  initialStatus: TourStatus;
  initialStepIndex: number;
  tourLabel: string;
  autoStart?: boolean;
  onAutoStartConsumed?: () => void;
}) {
  const driverRef = React.useRef<DriverInstance | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [status, setStatus] = React.useState(initialStatus);
  const [stepIndex, setStepIndex] = React.useState(initialStepIndex);
  React.useEffect(() => {
    return () => {
      driverRef.current?.destroy();
      driverRef.current = null;
    };
  }, []);

  const persist = React.useCallback(async (nextStatus: TourStatus, nextIndex: number) => {
    setStatus(nextStatus);
    setStepIndex(nextIndex);
    await updateTourProgressAction({ status: nextStatus, stepIndex: nextIndex });
  }, []);

  const runTour = React.useCallback(
    async (startIndex: number) => {
      if (steps.length === 0) return;
      setBusy(true);
      try {
        driverRef.current?.destroy();
        const { driver } = await import("driver.js");
        await import("driver.js/dist/driver.css");

        const reduce = prefersReducedMotion();
        const presentSteps = steps.filter((s) => {
          try {
            return Boolean(document.querySelector(s.element));
          } catch {
            return false;
          }
        });
        const effective = presentSteps.length > 0 ? presentSteps : steps;
        const start = Math.min(Math.max(0, startIndex), Math.max(0, effective.length - 1));

        const d = driver({
          showProgress: true,
          animate: !reduce,
          smoothScroll: !reduce,
          allowClose: true,
          overlayOpacity: 0.55,
          stagePadding: 6,
          stageRadius: 8,
          nextBtnText: "Next",
          prevBtnText: "Back",
          doneBtnText: "Done",
          progressText: "{{current}} of {{total}}",
          onDestroyStarted: () => {
            const idx = d.getActiveIndex() ?? start;
            const atEnd = idx >= effective.length - 1;
            void persist(atEnd ? "completed" : "skipped", idx);
            d.destroy();
          },
          onHighlighted: (_el, _step, opts) => {
            const idx = opts.state.activeIndex ?? 0;
            void persist("in_progress", idx);
          },
          steps: effective.map((s) => ({
            element: s.element,
            popover: {
              title: s.title,
              description: s.description,
              side: "bottom" as const,
              align: "start" as const,
            },
          })),
          onDestroyed: () => {
            driverRef.current = null;
          },
        });

        driverRef.current = d;
        await persist("in_progress", start);
        d.drive(start);
      } finally {
        setBusy(false);
      }
    },
    [persist, steps],
  );

  React.useEffect(() => {
    if (!autoStart) return;
    void runTour(0).finally(() => onAutoStartConsumed?.());
  }, [autoStart, onAutoStartConsumed, runTour]);

  async function skipTour() {
    driverRef.current?.destroy();
    await persist("skipped", stepIndex);
  }

  async function restartTour() {
    await persist("in_progress", 0);
    await runTour(0);
  }

  const canResume = status === "in_progress" && stepIndex > 0;

  return (
    <div
      className="flex flex-wrap items-center gap-2"
      data-tour="tour-controls"
      role="group"
      aria-label={tourLabel}
    >
      <Button
        type="button"
        size="sm"
        disabled={busy || steps.length === 0}
        onClick={() => void runTour(0)}
      >
        {status === "completed" ? "Replay tour" : "Start tour"}
      </Button>
      {canResume ? (
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={busy}
          onClick={() => void runTour(stepIndex)}
        >
          Resume
        </Button>
      ) : null}
      <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={() => void skipTour()}>
        Skip
      </Button>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        disabled={busy}
        onClick={() => void restartTour()}
      >
        Restart
      </Button>
      <span className="text-xs text-ink-muted" aria-live="polite">
        {status === "completed"
          ? "Tour completed"
          : status === "skipped"
            ? "Tour skipped — restart anytime"
            : status === "in_progress"
              ? `In progress · step ${stepIndex + 1}`
              : "Optional walkthrough"}
      </span>
    </div>
  );
}
