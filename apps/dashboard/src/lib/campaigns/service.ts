import { isFeatureEnabled } from "../feature-flags";
import { prepareApplicationDecision, canAcceptApplication } from "./applications";
import { prepareSubmissionReview, validateSubmissionDraft } from "./approvals";
import { validateBriefDraft, canEditBrief, briefVisibleToParticipant } from "./brief";
import { reconcileBudget, canApproveQuoteSnapshot } from "./budget";
import {
  validateMessageDraft,
  canAccessThread,
  isMessageRateLimited,
  validateAbuseReport,
} from "./communication";
import { snapshotCommission, canRewriteCommissionSnapshot } from "./commission";
import {
  validateDeliverableDraft,
  resolveDeliverableStatus,
  canAccessDeliverable,
} from "./deliverables";
import {
  assertApplicationsAllowed,
  assertCampaignsCommercialLive,
  assertCampaignsLive,
  assertCommunicationAllowed,
  assertDeliverablesAllowed,
  assertInvitationsAllowed,
  assertSettlementsAllowed,
  evaluateCampaignGates,
  type CampaignGateStatus,
} from "./gates";
import {
  canInviteCreator,
  isDuplicateInvitation,
  isInviteRateLimited,
  validateInvitationDraft,
} from "./invitations";
import { buildCompletionReport, canExportReport, filterReportsForTenant } from "./reports";
import {
  allowsInternalEscrow,
  isDuplicateSettlement,
  validateSettlementDraft,
} from "./settlements";
import { filterTimelineForTenant, sortTimelineEvents, validateTimelineEventDraft } from "./timeline";
import { canPublishCampaign, canTransitionLifecycle } from "./transitions";
import type { CampaignListPage, CampaignSummary, CampaignLifecycleStatus } from "./types";
import { validateWizardDraft, nextWizardStep } from "./wizard";

export function getCampaignGates(): CampaignGateStatus {
  return evaluateCampaignGates({
    campaignsLive: isFeatureEnabled("campaignsLive"),
    campaignsReads: isFeatureEnabled("campaignsReadsLive"),
    localCatalogWrites: isFeatureEnabled("localCatalogWrites"),
  });
}

function emptyList(page: number, pageSize: number, emptyReason: "gated" | "none"): CampaignListPage {
  return { items: [], page, pageSize, total: 0, emptyReason };
}

/**
 * Campaign list — reads when campaignsReadsLive; mutations stay on campaignsLive.
 * Empty store returns honest empty (no fabricated campaigns/metrics).
 */
export function listCampaigns(input: {
  organizationId: string;
  page?: number;
  pageSize?: number;
  campaigns?: CampaignSummary[];
}): CampaignListPage {
  const gates = getCampaignGates();
  const page = Math.max(1, input.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, input.pageSize ?? 20));

  if (!gates.listReadAllowed) {
    return emptyList(page, pageSize, "gated");
  }

  const store = (input.campaigns ?? []).filter(
    (c) => c.organizationId === input.organizationId,
  );
  const total = store.length;
  const start = (page - 1) * pageSize;
  const items = store.slice(start, start + pageSize);
  return {
    items,
    page,
    pageSize,
    total,
    emptyReason: total === 0 ? "none" : null,
  };
}

export function prepareWizardDraft(input: {
  draft: Parameters<typeof validateWizardDraft>[0];
}) {
  const gates = getCampaignGates();
  try {
    assertCampaignsLive(gates);
  } catch {
    return { ok: false as const, error: "campaigns_gated" };
  }
  const validated = validateWizardDraft(input.draft);
  if (!validated.ok) return { ok: false as const, error: validated.error };
  return {
    ok: true as const,
    value: validated.value,
    nextStep: nextWizardStep(validated.value.wizardStep),
  };
}

export function preparePublish(input: {
  campaign: Parameters<typeof canPublishCampaign>[0];
  fromStatus: CampaignLifecycleStatus;
}) {
  const gates = getCampaignGates();
  try {
    assertCampaignsCommercialLive(gates);
  } catch {
    return { ok: false as const, error: "campaigns_gated" };
  }
  if (!canPublishCampaign(input.campaign)) {
    return { ok: false as const, error: "publish_requirements_unmet" };
  }
  const toStatus: CampaignLifecycleStatus =
    input.fromStatus === "draft" ? "ready" : "published";
  if (input.fromStatus === "draft") {
    if (!canTransitionLifecycle("draft", "ready")) {
      return { ok: false as const, error: "invalid_transition" };
    }
    return { ok: true as const, toStatus: "ready" as const };
  }
  if (!canTransitionLifecycle(input.fromStatus, toStatus)) {
    return { ok: false as const, error: "invalid_transition" };
  }
  return { ok: true as const, toStatus };
}

export function prepareBrief(input: {
  draft: Parameters<typeof validateBriefDraft>[0];
  briefStatus: Parameters<typeof canEditBrief>[0]["briefStatus"];
  orgRole: Parameters<typeof canEditBrief>[0]["orgRole"];
}) {
  const gates = getCampaignGates();
  try {
    assertCampaignsLive(gates);
  } catch {
    return { ok: false as const, error: "campaigns_gated" };
  }
  if (!canEditBrief({ briefStatus: input.briefStatus, orgRole: input.orgRole })) {
    return { ok: false as const, error: "forbidden" };
  }
  const validated = validateBriefDraft(input.draft);
  if (!validated.ok) return { ok: false as const, error: validated.error };
  return { ok: true as const, value: validated.value };
}

export function prepareBudget(input: {
  budgetTotalMinor: number;
  allocations: Parameters<typeof reconcileBudget>[0]["allocations"];
  platformFeeBps?: number;
}) {
  const gates = getCampaignGates();
  try {
    assertCampaignsLive(gates);
  } catch {
    return { ok: false as const, error: "campaigns_gated" };
  }
  return reconcileBudget(input);
}

export function prepareInvitation(input: {
  draft: Parameters<typeof validateInvitationDraft>[0];
  creator: Parameters<typeof canInviteCreator>[0];
  existing: Array<{ campaignId: string; creatorProfileId: string }>;
  recentInviteCount: number;
}) {
  const gates = getCampaignGates();
  try {
    assertInvitationsAllowed(gates);
  } catch {
    return { ok: false as const, error: "campaign_invitations_gated" };
  }
  if (!canInviteCreator(input.creator)) {
    return { ok: false as const, error: "creator_not_opted_in" };
  }
  if (isInviteRateLimited({ recentInviteCount: input.recentInviteCount })) {
    return { ok: false as const, error: "rate_limited" };
  }
  const validated = validateInvitationDraft(input.draft);
  if (!validated.ok) return { ok: false as const, error: validated.error };
  if (isDuplicateInvitation(input.existing, validated.value)) {
    return { ok: false as const, error: "duplicate_invitation" };
  }
  return { ok: true as const, value: validated.value };
}

export function prepareApplicationReview(
  input: Parameters<typeof prepareApplicationDecision>[0] & {
    alreadyAcceptedForCampaign?: boolean;
  },
) {
  const gates = getCampaignGates();
  try {
    assertApplicationsAllowed(gates);
  } catch {
    return { ok: false as const, error: "campaign_applications_gated" };
  }
  if (input.toStatus === "accepted") {
    if (
      !canAcceptApplication({
        fromStatus: input.fromStatus,
        alreadyAcceptedForCampaign: Boolean(input.alreadyAcceptedForCampaign),
      })
    ) {
      return { ok: false as const, error: "cannot_accept" };
    }
  }
  return prepareApplicationDecision(input);
}

export function prepareDeliverable(input: {
  draft: Parameters<typeof validateDeliverableDraft>[0];
}) {
  const gates = getCampaignGates();
  try {
    assertDeliverablesAllowed(gates);
  } catch {
    return { ok: false as const, error: "campaign_deliverables_gated" };
  }
  return validateDeliverableDraft(input.draft);
}

export function prepareApproval(input: Parameters<typeof prepareSubmissionReview>[0]) {
  const gates = getCampaignGates();
  try {
    assertDeliverablesAllowed(gates);
  } catch {
    return { ok: false as const, error: "campaign_deliverables_gated" };
  }
  return prepareSubmissionReview(input);
}

export function prepareMessage(input: {
  draft: Parameters<typeof validateMessageDraft>[0];
  recentMessageCount: number;
  access: Parameters<typeof canAccessThread>[0];
}) {
  const gates = getCampaignGates();
  try {
    assertCommunicationAllowed(gates);
  } catch {
    return { ok: false as const, error: "campaign_communication_gated" };
  }
  if (!canAccessThread(input.access)) return { ok: false as const, error: "forbidden" };
  if (isMessageRateLimited({ recentMessageCount: input.recentMessageCount })) {
    return { ok: false as const, error: "rate_limited" };
  }
  return validateMessageDraft(input.draft);
}

export function prepareSettlement(input: {
  draft: Parameters<typeof validateSettlementDraft>[0];
  organizationId: string;
  existing: Array<{ organizationId: string; idempotencyKey: string }>;
}) {
  const gates = getCampaignGates();
  try {
    assertSettlementsAllowed(gates);
  } catch {
    return { ok: false as const, error: "campaign_settlements_gated" };
  }
  if (allowsInternalEscrow()) {
    return { ok: false as const, error: "internal_escrow_forbidden" };
  }
  const validated = validateSettlementDraft(input.draft);
  if (!validated.ok) return { ok: false as const, error: validated.error };
  if (
    isDuplicateSettlement(input.existing, {
      organizationId: input.organizationId,
      idempotencyKey: validated.value.idempotencyKey,
    })
  ) {
    return { ok: false as const, error: "duplicate_settlement" };
  }
  return { ok: true as const, value: validated.value };
}

export function prepareCompletionReport(
  input: Parameters<typeof buildCompletionReport>[0],
) {
  const gates = getCampaignGates();
  try {
    assertCampaignsLive(gates);
  } catch {
    return { ok: false as const, error: "campaigns_gated" };
  }
  return buildCompletionReport(input);
}

export {
  briefVisibleToParticipant,
  canApproveQuoteSnapshot,
  canAccessDeliverable,
  canExportReport,
  canRewriteCommissionSnapshot,
  filterReportsForTenant,
  filterTimelineForTenant,
  resolveDeliverableStatus,
  snapshotCommission,
  sortTimelineEvents,
  validateAbuseReport,
  validateSubmissionDraft,
  validateTimelineEventDraft,
};
