/** Campaign management domain types — scaffolding only; no fabricated metrics/GMV. */

export type CampaignLifecycleStatus =
  | "draft"
  | "ready"
  | "published"
  | "active"
  | "paused"
  | "completed"
  | "canceled"
  | "archived";

export type CampaignWizardStep =
  | "objective"
  | "audience"
  | "channels"
  | "budget"
  | "dates"
  | "review";

export type CampaignParticipantRole =
  | "owner"
  | "brand_reviewer"
  | "creator"
  | "agency_operator"
  | "observer";

export type CampaignParticipantStatus =
  | "invited"
  | "active"
  | "declined"
  | "removed"
  | "completed";

export type CampaignBriefStatus = "draft" | "pending_approval" | "approved" | "superseded";

export type CampaignInvitationStatus =
  | "pending"
  | "accepted"
  | "declined"
  | "expired"
  | "canceled";

export type CampaignApplicationStatus =
  | "submitted"
  | "shortlisted"
  | "accepted"
  | "rejected"
  | "withdrawn";

export type CampaignDeliverableStatus =
  | "assigned"
  | "in_progress"
  | "submitted"
  | "changes_requested"
  | "approved"
  | "overdue"
  | "canceled";

export type CampaignSubmissionStatus =
  | "submitted"
  | "under_review"
  | "approved"
  | "rejected"
  | "revision_requested";

export type CampaignSettlementStatus =
  | "pending"
  | "provider_submitted"
  | "confirmed"
  | "failed"
  | "canceled";

export type CampaignMetricSource = "self_reported" | "verified_provider" | "admin";

export type CampaignThreadVisibility = "participants" | "brand_only" | "creators_only";

export type CampaignSummary = {
  id: string;
  organizationId: string;
  name: string;
  lifecycleStatus: CampaignLifecycleStatus;
  wizardStep: CampaignWizardStep;
  objective: string | null;
  audienceSummary: string | null;
  channels: string[];
  budgetTotalMinor: number | null;
  currency: "INR";
  timezone: string;
  acceptingApplications: boolean;
  startsAt: string | null;
  endsAt: string | null;
  publishedAt: string | null;
};

export type CampaignListPage = {
  items: CampaignSummary[];
  page: number;
  pageSize: number;
  total: number;
  emptyReason: "gated" | "none" | null;
};

export type BudgetQuote = {
  subtotalMinor: number;
  platformFeeMinor: number;
  gstMinor: number;
  gstApplicable: boolean;
  gstNote: string;
  totalMinor: number;
  currency: "INR";
  feeBps: number;
};

export type TimelineEvent = {
  id: string;
  eventType: string;
  title: string;
  occurredAt: string;
  timezone: string;
};

export type CompletionReport = {
  campaignId: string;
  organizationId: string;
  approvedDeliverablesCount: number;
  budgetSpentMinor: number | null;
  feesMinor: number | null;
  reach: number | null;
  engagements: number | null;
  metricSource: CampaignMetricSource;
  metricSourceLabel: string;
};
