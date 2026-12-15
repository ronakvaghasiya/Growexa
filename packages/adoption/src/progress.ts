/** Persistent adoption progress shape (maps to `user_adoption_progress`). */

export type TourStatus = "not_started" | "in_progress" | "completed" | "skipped";

export type WizardStepId =
  | "welcome"
  | "goals"
  | "workspace"
  | "connections"
  | "template"
  | "tour_offer";

export type AdoptionProgress = {
  userId: string;
  organizationId: string | null;
  surface: "dashboard" | "admin";
  welcomeSeenAt: string | null;
  wizardStep: WizardStepId;
  wizardCompletedAt: string | null;
  tourStatus: TourStatus;
  tourStepIndex: number;
  tourCompletedAt: string | null;
  tourSkippedAt: string | null;
  checklistDismissedAt: string | null;
  updatedAt: string;
};

export type AdoptionProgressPatch = Partial<
  Pick<
    AdoptionProgress,
    | "welcomeSeenAt"
    | "wizardStep"
    | "wizardCompletedAt"
    | "tourStatus"
    | "tourStepIndex"
    | "tourCompletedAt"
    | "tourSkippedAt"
    | "checklistDismissedAt"
  >
>;

export function defaultAdoptionProgress(input: {
  userId: string;
  organizationId: string | null;
  surface: "dashboard" | "admin";
}): AdoptionProgress {
  return {
    userId: input.userId,
    organizationId: input.organizationId,
    surface: input.surface,
    welcomeSeenAt: null,
    wizardStep: "welcome",
    wizardCompletedAt: null,
    tourStatus: "not_started",
    tourStepIndex: 0,
    tourCompletedAt: null,
    tourSkippedAt: null,
    checklistDismissedAt: null,
    updatedAt: new Date(0).toISOString(),
  };
}

export function shouldShowWelcome(progress: AdoptionProgress): boolean {
  return progress.welcomeSeenAt == null;
}

export function shouldAutoStartTour(progress: AdoptionProgress): boolean {
  return (
    progress.tourStatus === "not_started" &&
    progress.welcomeSeenAt != null &&
    progress.tourSkippedAt == null
  );
}

export function canResumeTour(progress: AdoptionProgress): boolean {
  return progress.tourStatus === "in_progress" && progress.tourStepIndex > 0;
}

export function nextTourIndex(current: number, stepCount: number, delta: 1 | -1): number {
  if (stepCount <= 0) return 0;
  return Math.max(0, Math.min(stepCount - 1, current + delta));
}

export function applyTourAdvance(
  progress: AdoptionProgress,
  stepCount: number,
): AdoptionProgress {
  if (stepCount <= 0) {
    return {
      ...progress,
      tourStatus: "completed",
      tourCompletedAt: progress.tourCompletedAt ?? new Date().toISOString(),
    };
  }
  const next = progress.tourStepIndex + 1;
  if (next >= stepCount) {
    return {
      ...progress,
      tourStatus: "completed",
      tourStepIndex: stepCount - 1,
      tourCompletedAt: new Date().toISOString(),
    };
  }
  return {
    ...progress,
    tourStatus: "in_progress",
    tourStepIndex: next,
  };
}

export function applyTourBack(progress: AdoptionProgress): AdoptionProgress {
  return {
    ...progress,
    tourStatus: "in_progress",
    tourStepIndex: Math.max(0, progress.tourStepIndex - 1),
  };
}

export function applyTourSkip(progress: AdoptionProgress): AdoptionProgress {
  return {
    ...progress,
    tourStatus: "skipped",
    tourSkippedAt: new Date().toISOString(),
  };
}

export function applyTourRestart(progress: AdoptionProgress): AdoptionProgress {
  return {
    ...progress,
    tourStatus: "in_progress",
    tourStepIndex: 0,
    tourCompletedAt: null,
    tourSkippedAt: null,
  };
}
