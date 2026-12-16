/**
 * Campaigns Supabase repository — org-scoped list + draft create.
 */
import { createDashboardSupabase, dashboardSupabaseReady } from "../supabase";
import { isDeliverableOverdue } from "./deliverables";
import {
  getCampaignGates,
  listCampaigns,
  prepareApplicationReview,
  prepareApproval,
} from "./service";
import { sortTimelineEvents } from "./timeline";
import type {
  CampaignDeliverableStatus,
  CampaignListPage,
  CampaignLifecycleStatus,
  CampaignSummary,
  CampaignWizardStep,
  TimelineEvent,
} from "./types";
import type { WizardDraftInput } from "./wizard";
import { validateWizardDraft } from "./wizard";

type CampaignRow = {
  id: string;
  organization_id: string;
  name: string;
  lifecycle_status: CampaignLifecycleStatus;
  wizard_step: CampaignWizardStep;
  objective: string | null;
  audience_summary: string | null;
  channels: string[] | null;
  budget_total_minor: number | null;
  currency: string;
  timezone: string;
  accepting_applications: boolean;
  starts_at: string | null;
  ends_at: string | null;
  published_at: string | null;
};

function toSummary(row: CampaignRow): CampaignSummary {
  return {
    id: row.id,
    organizationId: row.organization_id,
    name: row.name,
    lifecycleStatus: row.lifecycle_status,
    wizardStep: row.wizard_step,
    objective: row.objective,
    audienceSummary: row.audience_summary,
    channels: row.channels ?? [],
    budgetTotalMinor: row.budget_total_minor,
    currency: "INR",
    timezone: row.timezone || "Asia/Kolkata",
    acceptingApplications: row.accepting_applications,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    publishedAt: row.published_at,
  };
}

export async function fetchOrgCampaigns(input: {
  organizationId: string;
  page?: number;
  pageSize?: number;
}): Promise<CampaignListPage> {
  const gates = getCampaignGates();
  const page = Math.max(1, input.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, input.pageSize ?? 20));

  if (!gates.listReadAllowed) {
    return listCampaigns({ organizationId: input.organizationId, page, pageSize, campaigns: [] });
  }

  if (!dashboardSupabaseReady()) {
    return listCampaigns({ organizationId: input.organizationId, page, pageSize, campaigns: [] });
  }

  const supabase = await createDashboardSupabase();
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const { data, count, error } = await supabase
    .from("campaigns")
    .select(
      "id, organization_id, name, lifecycle_status, wizard_step, objective, audience_summary, channels, budget_total_minor, currency, timezone, accepting_applications, starts_at, ends_at, published_at",
      { count: "exact" },
    )
    .eq("organization_id", input.organizationId)
    .order("created_at", { ascending: false })
    .range(from, to);

  if (error) {
    return { items: [], page, pageSize, total: 0, emptyReason: "none" };
  }

  const items = ((data ?? []) as CampaignRow[]).map(toSummary);
  const total = count ?? 0;
  return {
    items,
    page,
    pageSize,
    total,
    emptyReason: total === 0 ? "none" : null,
  };
}

export async function insertCampaignDraft(input: {
  organizationId: string;
  createdBy: string;
  draft: WizardDraftInput;
}): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const gates = getCampaignGates();
  if (!gates.managementAllowed) return { ok: false, error: "campaigns_gated" };

  const validated = validateWizardDraft(input.draft);
  if (!validated.ok) return { ok: false, error: validated.error };

  if (!dashboardSupabaseReady()) return { ok: false, error: "supabase_unconfigured" };
  const supabase = await createDashboardSupabase();
  const v = validated.value;

  const { data, error } = await supabase
    .from("campaigns")
    .insert({
      organization_id: input.organizationId,
      name: v.name,
      status: "draft",
      lifecycle_status: "draft",
      wizard_step: v.wizardStep,
      objective: v.objective,
      audience_summary: v.audienceSummary,
      channels: v.channels,
      budget_total_minor: v.budgetTotalMinor,
      currency: "INR",
      timezone: v.timezone,
      starts_at: v.startsAt,
      ends_at: v.endsAt,
      created_by: input.createdBy,
      accepting_applications: false,
    })
    .select("id")
    .single();

  if (error || !data) return { ok: false, error: "persist_failed" };
  return { ok: true, id: (data as { id: string }).id };
}

export type CampaignApplicationRow = {
  id: string;
  campaignId: string;
  organizationId: string;
  creatorProfileId: string;
  status: string;
  pitch: string | null;
  proposedPriceMinor: number | null;
  rejectionReason: string | null;
  createdAt: string;
  campaignName: string | null;
};

export async function fetchOrgCampaignApplications(input: {
  organizationId: string;
}): Promise<CampaignApplicationRow[]> {
  const gates = getCampaignGates();
  if (!gates.applicationsAllowed && !gates.listReadAllowed) return [];
  if (!dashboardSupabaseReady()) return [];
  const supabase = await createDashboardSupabase();
  const { data, error } = await supabase
    .from("campaign_applications")
    .select(
      "id, campaign_id, organization_id, creator_profile_id, status, pitch, proposed_price_minor, rejection_reason, created_at, campaigns(name)",
    )
    .eq("organization_id", input.organizationId)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error || !data) return [];
  return (
    data as Array<{
      id: string;
      campaign_id: string;
      organization_id: string;
      creator_profile_id: string;
      status: string;
      pitch: string | null;
      proposed_price_minor: number | null;
      rejection_reason: string | null;
      created_at: string;
      campaigns: { name: string } | { name: string }[] | null;
    }>
  ).map((row) => {
    const campaign = Array.isArray(row.campaigns) ? row.campaigns[0] : row.campaigns;
    return {
      id: row.id,
      campaignId: row.campaign_id,
      organizationId: row.organization_id,
      creatorProfileId: row.creator_profile_id,
      status: row.status,
      pitch: row.pitch,
      proposedPriceMinor: row.proposed_price_minor,
      rejectionReason: row.rejection_reason,
      createdAt: row.created_at,
      campaignName: campaign?.name ?? null,
    };
  });
}

export async function reviewCampaignApplication(input: {
  organizationId: string;
  decidedBy: string;
  applicationId: string;
  toStatus: "shortlisted" | "accepted" | "rejected";
  reason?: string | null;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const gates = getCampaignGates();
  if (!gates.applicationsAllowed) return { ok: false, error: "campaign_applications_gated" };
  if (!dashboardSupabaseReady()) return { ok: false, error: "supabase_unconfigured" };

  const supabase = await createDashboardSupabase();
  const { data: existing, error: lookupError } = await supabase
    .from("campaign_applications")
    .select("id, status, campaign_id")
    .eq("id", input.applicationId)
    .eq("organization_id", input.organizationId)
    .maybeSingle();
  if (lookupError || !existing) return { ok: false, error: "application_not_found" };

  const row = existing as { id: string; status: string; campaign_id: string };
  let alreadyAccepted = false;
  if (input.toStatus === "accepted") {
    const { count } = await supabase
      .from("campaign_applications")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", input.organizationId)
      .eq("campaign_id", row.campaign_id)
      .eq("status", "accepted");
    alreadyAccepted = (count ?? 0) > 0;
  }

  const prepared = prepareApplicationReview({
    applicationId: input.applicationId,
    fromStatus: row.status as
      | "submitted"
      | "shortlisted"
      | "accepted"
      | "rejected"
      | "withdrawn",
    toStatus: input.toStatus,
    reason: input.reason,
    alreadyAcceptedForCampaign: alreadyAccepted,
  });
  if (!prepared.ok) return { ok: false, error: prepared.error };

  const { error: updateError } = await supabase
    .from("campaign_applications")
    .update({
      status: prepared.value.toStatus,
      rejection_reason: prepared.value.reason,
      decided_by: input.decidedBy,
      decided_at: new Date().toISOString(),
    })
    .eq("id", input.applicationId)
    .eq("organization_id", input.organizationId)
    .eq("status", row.status);
  if (updateError) return { ok: false, error: "persist_failed" };
  return { ok: true };
}

export type CampaignDeliverableRow = {
  id: string;
  campaignId: string;
  organizationId: string;
  title: string;
  description: string | null;
  status: string;
  dueAt: string | null;
  overdue: boolean;
  campaignName: string | null;
};

export async function fetchOrgCampaignDeliverables(input: {
  organizationId: string;
}): Promise<CampaignDeliverableRow[]> {
  const gates = getCampaignGates();
  if (!gates.deliverablesAllowed && !gates.listReadAllowed) return [];
  if (!dashboardSupabaseReady()) return [];
  const supabase = await createDashboardSupabase();
  const { data, error } = await supabase
    .from("campaign_deliverables")
    .select("id, campaign_id, organization_id, title, description, status, due_at, campaigns(name)")
    .eq("organization_id", input.organizationId)
    .order("due_at", { ascending: true, nullsFirst: false })
    .limit(100);
  if (error || !data) return [];

  return (
    data as Array<{
      id: string;
      campaign_id: string;
      organization_id: string;
      title: string;
      description: string | null;
      status: string;
      due_at: string | null;
      campaigns: { name: string } | { name: string }[] | null;
    }>
  ).map((row) => {
    const campaign = Array.isArray(row.campaigns) ? row.campaigns[0] : row.campaigns;
    const status = row.status as CampaignDeliverableStatus;
    return {
      id: row.id,
      campaignId: row.campaign_id,
      organizationId: row.organization_id,
      title: row.title,
      description: row.description,
      status: row.status,
      dueAt: row.due_at,
      overdue: isDeliverableOverdue({ status, dueAt: row.due_at }),
      campaignName: campaign?.name ?? null,
    };
  });
}

export async function fetchOrgCampaignTimeline(input: {
  organizationId: string;
  timezone?: string;
}): Promise<TimelineEvent[]> {
  const gates = getCampaignGates();
  if (!gates.listReadAllowed && !gates.managementAllowed) return [];
  if (!dashboardSupabaseReady()) return [];
  const supabase = await createDashboardSupabase();
  const { data, error } = await supabase
    .from("campaign_timeline_events")
    .select("id, event_type, title, occurred_at, organization_id")
    .eq("organization_id", input.organizationId)
    .order("occurred_at", { ascending: true })
    .limit(200);
  if (error || !data) return [];
  return sortTimelineEvents(
    (
      data as Array<{
        id: string;
        event_type: string;
        title: string;
        occurred_at: string;
      }>
    ).map((row) => ({
      id: row.id,
      eventType: row.event_type,
      title: row.title,
      occurredAt: row.occurred_at,
    })),
    input.timezone || "Asia/Kolkata",
  );
}

export type CampaignCompletionReportRow = {
  id: string;
  campaignId: string;
  organizationId: string;
  campaignName: string | null;
  notes: string | null;
  approvedDeliverables: number;
  budgetSpentMinor: number | null;
  feesMinor: number | null;
  reach: number | null;
  engagements: number | null;
  metricSource: string;
  createdAt: string;
};

export async function fetchOrgCampaignReports(input: {
  organizationId: string;
}): Promise<CampaignCompletionReportRow[]> {
  const gates = getCampaignGates();
  if (!gates.listReadAllowed && !gates.managementAllowed) return [];
  if (!dashboardSupabaseReady()) return [];
  const supabase = await createDashboardSupabase();
  const { data, error } = await supabase
    .from("campaign_completion_reports")
    .select(
      "id, campaign_id, organization_id, notes, approved_deliverables_count, budget_spent_minor, fees_minor, reach, engagements, metric_source, created_at, campaigns(name)",
    )
    .eq("organization_id", input.organizationId)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error || !data) return [];
  return (
    data as Array<{
      id: string;
      campaign_id: string;
      organization_id: string;
      notes: string | null;
      approved_deliverables_count: number;
      budget_spent_minor: number | null;
      fees_minor: number | null;
      reach: number | null;
      engagements: number | null;
      metric_source: string;
      created_at: string;
      campaigns: { name: string } | { name: string }[] | null;
    }>
  ).map((row) => {
    const campaign = Array.isArray(row.campaigns) ? row.campaigns[0] : row.campaigns;
    return {
      id: row.id,
      campaignId: row.campaign_id,
      organizationId: row.organization_id,
      campaignName: campaign?.name ?? null,
      notes: row.notes,
      approvedDeliverables: row.approved_deliverables_count,
      budgetSpentMinor: row.budget_spent_minor,
      feesMinor: row.fees_minor,
      reach: row.reach,
      engagements: row.engagements,
      metricSource: row.metric_source,
      createdAt: row.created_at,
    };
  });
}

export type CampaignSubmissionRow = {
  id: string;
  deliverableId: string;
  organizationId: string;
  version: number;
  status: string;
  contentUrl: string | null;
  notes: string | null;
  reviewReason: string | null;
  deliverableTitle: string | null;
  campaignName: string | null;
  submittedAt: string;
};

export async function fetchOrgPendingSubmissions(input: {
  organizationId: string;
}): Promise<CampaignSubmissionRow[]> {
  const gates = getCampaignGates();
  if (!gates.deliverablesAllowed && !gates.listReadAllowed) return [];
  if (!dashboardSupabaseReady()) return [];
  const supabase = await createDashboardSupabase();
  const { data, error } = await supabase
    .from("campaign_deliverable_submissions")
    .select(
      "id, deliverable_id, organization_id, version, status, content_url, notes, review_reason, submitted_at, campaign_deliverables(title, campaigns(name))",
    )
    .eq("organization_id", input.organizationId)
    .in("status", ["submitted", "under_review", "revision_requested"])
    .order("submitted_at", { ascending: false })
    .limit(100);
  if (error || !data) return [];
  return (
    data as Array<{
      id: string;
      deliverable_id: string;
      organization_id: string;
      version: number;
      status: string;
      content_url: string | null;
      notes: string | null;
      review_reason: string | null;
      submitted_at: string;
      campaign_deliverables:
        | { title: string; campaigns: { name: string } | { name: string }[] | null }
        | Array<{ title: string; campaigns: { name: string } | { name: string }[] | null }>
        | null;
    }>
  ).map((row) => {
    const deliverable = Array.isArray(row.campaign_deliverables)
      ? row.campaign_deliverables[0]
      : row.campaign_deliverables;
    const campaign = deliverable
      ? Array.isArray(deliverable.campaigns)
        ? deliverable.campaigns[0]
        : deliverable.campaigns
      : null;
    return {
      id: row.id,
      deliverableId: row.deliverable_id,
      organizationId: row.organization_id,
      version: row.version,
      status: row.status,
      contentUrl: row.content_url,
      notes: row.notes,
      reviewReason: row.review_reason,
      deliverableTitle: deliverable?.title ?? null,
      campaignName: campaign?.name ?? null,
      submittedAt: row.submitted_at,
    };
  });
}

export async function reviewCampaignSubmission(input: {
  organizationId: string;
  reviewedBy: string;
  reviewerRole: "owner" | "admin" | "member" | "brand_reviewer";
  submissionId: string;
  toStatus: "approved" | "rejected" | "revision_requested" | "under_review";
  reason?: string | null;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const gates = getCampaignGates();
  if (!gates.deliverablesAllowed) return { ok: false, error: "campaign_deliverables_gated" };
  if (!dashboardSupabaseReady()) return { ok: false, error: "supabase_unconfigured" };

  const supabase = await createDashboardSupabase();
  const { data: existing, error: lookupError } = await supabase
    .from("campaign_deliverable_submissions")
    .select("id, status")
    .eq("id", input.submissionId)
    .eq("organization_id", input.organizationId)
    .maybeSingle();
  if (lookupError || !existing) return { ok: false, error: "submission_not_found" };

  const prepared = prepareApproval({
    fromStatus: (existing as { status: string }).status as
      | "submitted"
      | "under_review"
      | "approved"
      | "rejected"
      | "revision_requested",
    toStatus: input.toStatus,
    reason: input.reason,
    reviewerRole: input.reviewerRole,
  });
  if (!prepared.ok) return { ok: false, error: prepared.error };

  const { error: updateError } = await supabase
    .from("campaign_deliverable_submissions")
    .update({
      status: prepared.value.toStatus,
      review_reason: prepared.value.reason,
      reviewed_by: input.reviewedBy,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", input.submissionId)
    .eq("organization_id", input.organizationId)
    .eq("status", (existing as { status: string }).status);
  if (updateError) return { ok: false, error: "persist_failed" };
  return { ok: true };
}

export async function fetchCreatorOptIn(
  creatorProfileId: string,
): Promise<{ profileId: string; directoryOptIn: boolean; status: string } | null> {
  if (!dashboardSupabaseReady()) return null;
  const supabase = await createDashboardSupabase();
  const { data, error } = await supabase
    .from("marketplace_creator_profiles")
    .select("id, directory_opt_in, status")
    .eq("id", creatorProfileId)
    .maybeSingle();
  if (error || !data) return null;
  const row = data as { id: string; directory_opt_in: boolean; status: string };
  return {
    profileId: row.id,
    directoryOptIn: Boolean(row.directory_opt_in),
    status: row.status,
  };
}

export async function fetchOrgInvitationContext(input: {
  organizationId: string;
  campaignId: string;
}): Promise<{
  campaignOwned: boolean;
  existing: Array<{ campaignId: string; creatorProfileId: string }>;
  recentInviteCount: number;
}> {
  if (!dashboardSupabaseReady()) {
    return { campaignOwned: false, existing: [], recentInviteCount: 0 };
  }
  const supabase = await createDashboardSupabase();

  const { data: campaign } = await supabase
    .from("campaigns")
    .select("id")
    .eq("id", input.campaignId)
    .eq("organization_id", input.organizationId)
    .maybeSingle();

  const { data: existingRows } = await supabase
    .from("campaign_invitations")
    .select("campaign_id, creator_profile_id")
    .eq("organization_id", input.organizationId)
    .eq("campaign_id", input.campaignId);

  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count } = await supabase
    .from("campaign_invitations")
    .select("id", { count: "exact", head: true })
    .eq("organization_id", input.organizationId)
    .gte("created_at", dayAgo);

  return {
    campaignOwned: Boolean(campaign),
    existing: ((existingRows ?? []) as Array<{ campaign_id: string; creator_profile_id: string }>).map(
      (r) => ({ campaignId: r.campaign_id, creatorProfileId: r.creator_profile_id }),
    ),
    recentInviteCount: count ?? 0,
  };
}

export async function insertCampaignInvitation(input: {
  organizationId: string;
  invitedBy: string;
  campaignId: string;
  creatorProfileId: string;
  message: string | null;
  expiresAt: string | null;
}): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const gates = getCampaignGates();
  if (!gates.invitationsAllowed) return { ok: false, error: "campaign_invitations_gated" };
  if (!dashboardSupabaseReady()) return { ok: false, error: "supabase_unconfigured" };

  const supabase = await createDashboardSupabase();
  const { data, error } = await supabase
    .from("campaign_invitations")
    .insert({
      campaign_id: input.campaignId,
      organization_id: input.organizationId,
      creator_profile_id: input.creatorProfileId,
      invited_by: input.invitedBy,
      status: "pending",
      message: input.message,
      expires_at: input.expiresAt,
    })
    .select("id")
    .single();

  if (error || !data) return { ok: false, error: "persist_failed" };
  return { ok: true, id: (data as { id: string }).id };
}
