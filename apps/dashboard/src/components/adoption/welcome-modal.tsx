"use client";

import * as React from "react";
import { BrandMark, Button } from "@growexa/ui";
import { markWelcomeSeenAction } from "@/lib/adoption/actions";

export function WelcomeModal({
  displayName,
  workspaceName,
  orgTypeLabel,
  show,
  onStartTour,
}: {
  displayName: string | null;
  workspaceName: string;
  orgTypeLabel: string;
  show: boolean;
  onStartTour?: () => void;
}) {
  const [open, setOpen] = React.useState(show);
  const [saving, setSaving] = React.useState(false);
  const dialogRef = React.useRef<HTMLDivElement>(null);
  const onStartTourRef = React.useRef(onStartTour);
  onStartTourRef.current = onStartTour;

  React.useEffect(() => {
    setOpen(show);
  }, [show]);

  const dismiss = React.useCallback(async (startTour: boolean) => {
    setSaving(true);
    try {
      await markWelcomeSeenAction();
      setOpen(false);
      if (startTour) onStartTourRef.current?.();
    } finally {
      setSaving(false);
    }
  }, []);

  React.useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    dialogRef.current?.querySelector<HTMLElement>("button")?.focus();
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") void dismiss(false);
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      previouslyFocused?.focus();
    };
  }, [open, dismiss]);

  if (!open) return null;

  const greeting = displayName?.trim() ? `Welcome, ${displayName.trim()}` : "Welcome to Growexa";

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" role="presentation">
      <button
        type="button"
        className="absolute inset-0 bg-ink/45 motion-safe:animate-in motion-safe:fade-in"
        aria-label="Dismiss welcome"
        disabled={saving}
        onClick={() => void dismiss(false)}
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="gx-welcome-title"
        className="relative z-[81] w-full max-w-md rounded-xl border border-border bg-bg-elevated p-6 shadow-lg motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95"
      >
        <div className="mb-4 flex items-center gap-2.5">
          <BrandMark className="h-9 w-9" />
          <span className="font-display text-lg font-semibold tracking-tight text-ink">Growexa</span>
        </div>
        <h2 id="gx-welcome-title" className="font-display text-xl font-semibold text-ink">
          {greeting}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">
          You’re in <span className="font-medium text-ink">{workspaceName}</span> as a{" "}
          <span className="font-medium text-ink">{orgTypeLabel}</span> workspace. Take a short tour of
          permitted tools, or jump straight in — progress saves automatically.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Button type="button" disabled={saving} onClick={() => void dismiss(true)}>
            Start quick tour
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={saving}
            onClick={() => void dismiss(false)}
          >
            Continue to workspace
          </Button>
        </div>
      </div>
    </div>
  );
}
