import assert from "node:assert/strict";
import test from "node:test";
import { prepareApplicationDecision, canAcceptApplication } from "./applications";
import { prepareSubmissionReview, validateSubmissionDraft } from "./approvals";
import { validateBriefDraft, briefVisibleToParticipant, canEditBrief } from "./brief";
import { reconcileBudget } from "./budget";
import { canAccessThread, sanitizeMessageBody, validateMessageDraft } from "./communication";
import { calculateCommission, canRewriteCommissionSnapshot, snapshotCommission } from "./commission";
import {
  isDeliverableOverdue,
  resolveDeliverableStatus,
  validateDeliverableDraft,
} from "./deliverables";
import { evaluateCampaignGates } from "./gates";
import {
  canInviteCreator,
  isDuplicateInvitation,
  isInviteRateLimited,
  validateInvitationDraft,
} from "./invitations";
import { buildCompletionReport, metricSourceLabel } from "./reports";
import {
  allowsInternalEscrow,
  isDuplicateSettlement,
  validateSettlementDraft,
} from "./settlements";
import {
  getCampaignGates,
  listCampaigns,
  prepareInvitation,
  preparePublish,
  prepareSettlement,
  prepareWizardDraft,
} from "./service";
import { sortTimelineEvents } from "./timeline";
import { canPublishCampaign, canTransitionLifecycle } from "./transitions";
import { nextWizardStep, validateWizardDraft } from "./wizard";

test("campaign gates fail closed by default", () => {
  const gates = evaluateCampaignGates({ campaignsLive: false, env: {} });
  assert.equal(gates.campaignsLiveFlag, false);
  assert.equal(gates.managementAllowed, false);
  assert.equal(gates.listReadAllowed, false);
  assert.equal(gates.invitationsAllowed, false);
  assert.equal(gates.applicationsAllowed, false);
  assert.equal(gates.deliverablesAllowed, false);
  assert.equal(gates.communicationAllowed, false);
  assert.equal(gates.settlementsAllowed, false);
  assert.ok(gates.reasons.length > 0);
});

test("campaign reads unlock list without campaignsLive", () => {
  const gates = evaluateCampaignGates({
    campaignsLive: false,
    campaignsReads: true,
    env: {},
  });
  assert.equal(gates.campaignsLiveFlag, false);
  assert.equal(gates.managementAllowed, false);
  assert.equal(gates.listReadAllowed, true);
});

test("listCampaigns returns honest empty without fabricating campaigns", () => {
  const page = listCampaigns({
    organizationId: "22222222-2222-4222-8222-222222222222",
    campaigns: [],
  });
  assert.equal(page.total, 0);
  // Batch I — campaignsReadsLive unlocks reads → honest empty, not gated shell
  assert.equal(page.emptyReason, "none");
  assert.equal(getCampaignGates().campaignsLiveFlag, false);
  assert.equal(getCampaignGates().listReadAllowed, true);
});

test("wizard validates steps; publish requires required fields", () => {
  const bad = validateWizardDraft({ name: "" });
  assert.equal(bad.ok, false);

  const ok = validateWizardDraft({
    name: "Spring launch",
    objective: "Awareness",
    audienceSummary: "IN metro 18-34",
    channels: ["instagram", "youtube"],
    budgetTotalMinor: 50_000_00,
    startsAt: "2026-04-01T00:00:00.000Z",
    endsAt: "2026-04-30T00:00:00.000Z",
    wizardStep: "objective",
  });
  assert.equal(ok.ok, true);
  if (ok.ok) assert.equal(nextWizardStep(ok.value.wizardStep), "audience");

  assert.equal(
    canPublishCampaign({
      lifecycleStatus: "draft",
      name: "Spring launch",
      objective: "Awareness",
      audienceSummary: "IN metro",
      channels: ["instagram"],
      budgetTotalMinor: 1000,
      startsAt: "2026-04-01T00:00:00.000Z",
      endsAt: "2026-04-30T00:00:00.000Z",
    }),
    true,
  );

  // Batch K — localCatalogWrites unlocks draft prepare; commercial publish stays gated
  const drafted = prepareWizardDraft({ draft: { name: "Local draft" } });
  assert.equal(drafted.ok, true);

  const pub = preparePublish({
    fromStatus: "draft",
    campaign: {
      lifecycleStatus: "draft",
      name: "Spring launch",
      objective: "Awareness",
      audienceSummary: "IN metro",
      channels: ["instagram"],
      budgetTotalMinor: 1000,
      startsAt: "2026-04-01T00:00:00.000Z",
      endsAt: "2026-04-30T00:00:00.000Z",
    },
  });
  assert.equal(pub.ok, false);
});

test("localCatalogWrites unlocks management + local deliverables without commercial campaignsLive", () => {
  const gates = evaluateCampaignGates({
    campaignsLive: false,
    campaignsReads: true,
    localCatalogWrites: true,
    env: {},
  });
  assert.equal(gates.managementAllowed, true);
  assert.equal(gates.invitationsAllowed, true);
  assert.equal(gates.applicationsAllowed, true);
  assert.equal(gates.deliverablesAllowed, true);
  assert.equal(gates.campaignsLiveFlag, false);
  assert.equal(gates.settlementsAllowed, false);
  assert.equal(gates.communicationAllowed, false);
});

test("brief versioning visibility + edit ACL", () => {
  const brief = validateBriefDraft({
    requirements: "Post 2 reels",
    deliverablesSummary: "2x IG reels",
    disclosureNotes: "#ad",
    approvalCriteria: "Brand must approve before publish",
  });
  assert.equal(brief.ok, true);
  assert.equal(
    briefVisibleToParticipant({ briefStatus: "draft", viewerRole: "creator" }),
    false,
  );
  assert.equal(
    briefVisibleToParticipant({ briefStatus: "approved", viewerRole: "creator" }),
    true,
  );
  assert.equal(canEditBrief({ briefStatus: "approved", orgRole: "admin" }), false);
  assert.equal(canEditBrief({ briefStatus: "draft", orgRole: "admin" }), true);
});

test("budget reconcile: server totals; overspend denied; GST honest", () => {
  const over = reconcileBudget({
    budgetTotalMinor: 1000,
    allocations: [
      { label: "Creator A", amountMinor: 800 },
      { label: "Creator B", amountMinor: 300 },
    ],
  });
  assert.equal(over.ok, false);

  const ok = reconcileBudget({
    budgetTotalMinor: 10_000,
    allocations: [{ label: "Creator A", amountMinor: 8_000 }],
    platformFeeBps: 500,
  });
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.quote.platformFeeMinor, 400);
    assert.equal(ok.quote.gstApplicable, false);
    assert.equal(ok.quote.totalMinor, 8400);
  }
});

test("invitations: opt-in + duplicate + rate limit", () => {
  assert.equal(
    canInviteCreator({ profileId: "p", directoryOptIn: false, status: "published" }),
    false,
  );
  assert.equal(
    canInviteCreator({ profileId: "p", directoryOptIn: true, status: "published" }),
    true,
  );
  const campaignId = "11111111-1111-4111-8111-111111111111";
  const creatorProfileId = "22222222-2222-4222-8222-222222222222";
  assert.equal(
    isDuplicateInvitation([{ campaignId, creatorProfileId }], { campaignId, creatorProfileId }),
    true,
  );
  assert.equal(isInviteRateLimited({ recentInviteCount: 20 }), true);

  // Batch L — localCatalogWrites unlocks invitation prepare (commercial publish still gated)
  const localInvite = prepareInvitation({
    draft: { campaignId, creatorProfileId },
    creator: { profileId: creatorProfileId, directoryOptIn: true, status: "published" },
    existing: [],
    recentInviteCount: 0,
  });
  assert.equal(localInvite.ok, true);
  assert.equal(getCampaignGates().campaignsLiveFlag, false);
  assert.equal(getCampaignGates().settlementsAllowed, false);

  const valid = validateInvitationDraft({ campaignId, creatorProfileId, message: "Join?" });
  assert.equal(valid.ok, true);
});

test("application transitions + rejection reason + atomic accept", () => {
  const appId = "33333333-3333-4333-8333-333333333333";
  const bad = prepareApplicationDecision({
    applicationId: appId,
    fromStatus: "submitted",
    toStatus: "rejected",
  });
  assert.equal(bad.ok, false);

  const ok = prepareApplicationDecision({
    applicationId: appId,
    fromStatus: "shortlisted",
    toStatus: "accepted",
  });
  assert.equal(ok.ok, true);
  assert.equal(canAcceptApplication({ fromStatus: "accepted", alreadyAcceptedForCampaign: false }), false);
  assert.equal(
    canAcceptApplication({ fromStatus: "shortlisted", alreadyAcceptedForCampaign: true }),
    false,
  );
});

test("deliverables overdue accuracy + submission review ACL", () => {
  const due = validateDeliverableDraft({
    title: "Reel 1",
    dueAt: "2020-01-01T00:00:00.000Z",
  });
  assert.equal(due.ok, true);
  assert.equal(
    isDeliverableOverdue({
      status: "in_progress",
      dueAt: "2020-01-01T00:00:00.000Z",
    }),
    true,
  );
  assert.equal(
    resolveDeliverableStatus({
      status: "in_progress",
      dueAt: "2020-01-01T00:00:00.000Z",
    }),
    "overdue",
  );

  const denied = prepareSubmissionReview({
    fromStatus: "submitted",
    toStatus: "approved",
    reviewerRole: "member",
  });
  assert.equal(denied.ok, false);

  const reject = prepareSubmissionReview({
    fromStatus: "under_review",
    toStatus: "rejected",
    reviewerRole: "admin",
  });
  assert.equal(reject.ok, false);

  const rejectOk = prepareSubmissionReview({
    fromStatus: "under_review",
    toStatus: "rejected",
    reason: "Off brief",
    reviewerRole: "brand_reviewer",
  });
  assert.equal(rejectOk.ok, true);

  const sub = validateSubmissionDraft({ contentUrl: "http://insecure" });
  assert.equal(sub.ok, false);
});

test("timeline chronological; communication sanitize + ACL", () => {
  const events = sortTimelineEvents(
    [
      {
        id: "2",
        eventType: "deadline",
        title: "Due",
        occurredAt: "2026-04-10T00:00:00.000Z",
      },
      {
        id: "1",
        eventType: "milestone",
        title: "Kickoff",
        occurredAt: "2026-04-01T00:00:00.000Z",
      },
    ],
    "Asia/Kolkata",
  );
  assert.equal(events[0]?.id, "1");
  assert.equal(events[1]?.id, "2");

  assert.equal(sanitizeMessageBody("<script>x</script>hello"), "hello");
  assert.equal(validateMessageDraft({ body: "<b>hi</b>" }).ok, true);
  assert.equal(
    canAccessThread({
      isParticipant: true,
      visibility: "brand_only",
      viewerRole: "creator",
    }),
    false,
  );
});

test("commission floor rounding; no retroactive rewrite; settlements fail-closed", () => {
  const calc = calculateCommission({ baseAmountMinor: 1000, feeBps: 333 });
  assert.equal(calc.ok, true);
  if (calc.ok) assert.equal(calc.feeMinor, 33);

  const snap = snapshotCommission({
    rule: { id: "r1", version: 2, feeBps: 500, active: true },
    baseAmountMinor: 10_000,
  });
  assert.equal(snap.ok, true);
  assert.equal(canRewriteCommissionSnapshot(), false);

  assert.equal(allowsInternalEscrow(), false);
  const settle = validateSettlementDraft({
    campaignId: "c1",
    amountMinor: 5000,
    idempotencyKey: "idem-key-01",
    beneficiaryVerified: false,
  });
  assert.equal(settle.ok, false);

  assert.equal(
    isDuplicateSettlement(
      [{ organizationId: "o1", idempotencyKey: "idem-key-01" }],
      { organizationId: "o1", idempotencyKey: "idem-key-01" },
    ),
    true,
  );

  const gated = prepareSettlement({
    draft: {
      campaignId: "c1",
      amountMinor: 5000,
      idempotencyKey: "idem-key-01",
      beneficiaryVerified: true,
    },
    organizationId: "o1",
    existing: [],
  });
  assert.equal(gated.ok, false);
});

test("completion reports: null metrics distinct from zero; labeled sources", () => {
  const report = buildCompletionReport({
    campaignId: "c1",
    organizationId: "o1",
    approvedDeliverablesCount: 2,
    reach: null,
    engagements: 0,
    metricSource: "self_reported",
  });
  assert.equal(report.ok, true);
  if (report.ok) {
    assert.equal(report.report.reach, null);
    assert.equal(report.report.engagements, 0);
    assert.equal(report.report.metricSourceLabel, metricSourceLabel("self_reported"));
  }
  assert.ok(canTransitionLifecycle("active", "completed"));
});
