import type { AdoptionProgress, TourStatus, WizardStepId } from "@growexa/adoption";

export type VisitFlags = {
  automation?: boolean;
  studio?: boolean;
  brandHome?: boolean;
  mediaHome?: boolean;
  integrations?: boolean;
  help?: boolean;
  feedback?: boolean;
};

export type ProgressRow = {
  id: string;
  user_id: string;
  organization_id: string | null;
  surface: "dashboard" | "admin";
  welcome_seen_at: string | null;
  wizard_step: string;
  wizard_completed_at: string | null;
  tour_status: TourStatus;
  tour_step_index: number;
  tour_completed_at: string | null;
  tour_skipped_at: string | null;
  checklist_dismissed_at: string | null;
  visit_flags: VisitFlags | null;
  updated_at: string;
};

export function rowToProgress(row: ProgressRow): AdoptionProgress & { visitFlags: VisitFlags } {
  return {
    userId: row.user_id,
    organizationId: row.organization_id,
    surface: row.surface,
    welcomeSeenAt: row.welcome_seen_at,
    wizardStep: (row.wizard_step as WizardStepId) || "welcome",
    wizardCompletedAt: row.wizard_completed_at,
    tourStatus: row.tour_status,
    tourStepIndex: row.tour_step_index,
    tourCompletedAt: row.tour_completed_at,
    tourSkippedAt: row.tour_skipped_at,
    checklistDismissedAt: row.checklist_dismissed_at,
    updatedAt: row.updated_at,
    visitFlags: row.visit_flags ?? {},
  };
}
