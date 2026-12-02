import type {
  CampaignApplicationStatus,
  CampaignDeliverableStatus,
  CampaignLifecycleStatus,
  CampaignSubmissionStatus,
} from "./types";

const LIFECYCLE: Record<CampaignLifecycleStatus, CampaignLifecycleStatus[]> = {
  draft: ["ready", "canceled"],
  ready: ["published", "draft", "canceled"],
  published: ["active", "paused", "canceled"],
  active: ["paused", "completed", "canceled"],
  paused: ["active", "canceled"],
  completed: ["archived"],
  canceled: ["archived"],
  archived: [],
};

const APPLICATION: Record<CampaignApplicationStatus, CampaignApplicationStatus[]> = {
  submitted: ["shortlisted", "accepted", "rejected", "withdrawn"],
  shortlisted: ["accepted", "rejected", "withdrawn"],
  accepted: [],
  rejected: [],
  withdrawn: [],
};

const DELIVERABLE: Record<CampaignDeliverableStatus, CampaignDeliverableStatus[]> = {
  assigned: ["in_progress", "canceled", "overdue"],
  in_progress: ["submitted", "canceled", "overdue"],
  submitted: ["changes_requested", "approved", "overdue"],
  changes_requested: ["in_progress", "submitted", "canceled", "overdue"],
  approved: [],
  overdue: ["in_progress", "submitted", "canceled"],
  canceled: [],
};

const SUBMISSION: Record<CampaignSubmissionStatus, CampaignSubmissionStatus[]> = {
  submitted: ["under_review", "revision_requested", "rejected", "approved"],
  under_review: ["approved", "rejected", "revision_requested"],
  approved: [],
  rejected: [],
  revision_requested: [],
};

export function canTransitionLifecycle(
  from: CampaignLifecycleStatus,
  to: CampaignLifecycleStatus,
): boolean {
  return LIFECYCLE[from]?.includes(to) ?? false;
}

export function canTransitionApplication(
  from: CampaignApplicationStatus,
  to: CampaignApplicationStatus,
): boolean {
  return APPLICATION[from]?.includes(to) ?? false;
}

export function canTransitionDeliverable(
  from: CampaignDeliverableStatus,
  to: CampaignDeliverableStatus,
): boolean {
  return DELIVERABLE[from]?.includes(to) ?? false;
}

export function canTransitionSubmission(
  from: CampaignSubmissionStatus,
  to: CampaignSubmissionStatus,
): boolean {
  return SUBMISSION[from]?.includes(to) ?? false;
}

/** Publish requires required wizard fields + ready/published path. */
export function canPublishCampaign(input: {
  lifecycleStatus: CampaignLifecycleStatus;
  name: string;
  objective: string | null;
  audienceSummary: string | null;
  channels: string[];
  budgetTotalMinor: number | null;
  startsAt: string | null;
  endsAt: string | null;
}): boolean {
  if (input.lifecycleStatus !== "ready" && input.lifecycleStatus !== "draft") {
    return false;
  }
  if (!input.name.trim()) return false;
  if (!input.objective?.trim()) return false;
  if (!input.audienceSummary?.trim()) return false;
  if (!input.channels.length) return false;
  if (input.budgetTotalMinor === null || input.budgetTotalMinor < 0) return false;
  if (!input.startsAt || !input.endsAt) return false;
  const start = Date.parse(input.startsAt);
  const end = Date.parse(input.endsAt);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return false;
  return true;
}
