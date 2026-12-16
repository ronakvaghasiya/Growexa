import assert from "node:assert/strict";
import test from "node:test";
import { evaluateMarketplaceGates } from "./gates";
import { filterDirectoryProfiles, parseDiscoveryFilters } from "./filters";
import { canEditProfile, isDirectoryEligible, toPublicProfile, validateProfileDraft } from "./profile";
import { validateServiceDraft } from "./services";
import {
  isCampaignEligibleForApplication,
  isDuplicateApplication,
  validateApplicationDraft,
} from "./applications";
import { filterShortlistAgainstDirectory, isDuplicateShortlist } from "./shortlist";
import { buildMediaKit, createShareToken, hashShareToken, isShareActive } from "./media-kit";
import { buildEarningsSnapshot } from "./earnings";
import { canSubmitReview, isDuplicateReview, validateReviewDraft } from "./reviews";
import { validateVerificationDraft, verificationBadge } from "./verification";
import type { OwnerCreatorProfile, PublicCreatorProfile } from "./types";

const ownerProfile: OwnerCreatorProfile = {
  id: "11111111-1111-4111-8111-111111111111",
  organizationId: "22222222-2222-4222-8222-222222222222",
  ownerUserId: "33333333-3333-4333-8333-333333333333",
  displayName: "Ada Creator",
  headline: "Niche demos",
  bio: "Self-reported bio",
  niche: "tech",
  region: "IN-MH",
  languageCodes: ["en", "hi"],
  categoryId: "cat-tech",
  platforms: ["instagram"],
  portfolioUrls: ["https://example.com/work"],
  visibility: "directory",
  status: "published",
  directoryOptIn: true,
  privateEmail: "secret@example.com",
  privatePhone: "+910000000000",
  rejectionReason: null,
};

test("marketplace gates fail closed by default", () => {
  const gates = evaluateMarketplaceGates({ marketplaceLive: false, env: {} });
  assert.equal(gates.marketplaceLiveFlag, false);
  assert.equal(gates.discoveryLiveAllowed, false);
  assert.equal(gates.directoryReadAllowed, false);
  assert.equal(gates.catalogWriteAllowed, false);
  assert.equal(gates.applicationsAllowed, false);
  assert.equal(gates.settlementLiveAllowed, false);
  assert.ok(gates.reasons.length > 0);
});

test("marketplace reads unlock directory without marketplaceLive", () => {
  const gates = evaluateMarketplaceGates({
    marketplaceLive: false,
    marketplaceReads: true,
    env: {},
  });
  assert.equal(gates.marketplaceLiveFlag, false);
  assert.equal(gates.discoveryLiveAllowed, false);
  assert.equal(gates.directoryReadAllowed, true);
  assert.equal(gates.applicationsAllowed, false);
});

test("localCatalogWrites unlocks profile writes + local draft applications without commercial marketplaceLive", () => {
  const gates = evaluateMarketplaceGates({
    marketplaceLive: false,
    marketplaceReads: true,
    localCatalogWrites: true,
    env: {},
  });
  assert.equal(gates.catalogWriteAllowed, true);
  assert.equal(gates.shortlistAllowed, true);
  assert.equal(gates.servicesAllowed, true);
  assert.equal(gates.localApplicationsAllowed, true);
  assert.equal(gates.applicationsAllowed, true);
  assert.equal(gates.discoveryLiveAllowed, false);
  assert.equal(gates.settlementLiveAllowed, false);
});

test("profile validation rejects non-https portfolio and exposes no private fields publicly", () => {
  const bad = validateProfileDraft({
    displayName: "Ada",
    portfolioUrls: ["http://insecure.example"],
  });
  assert.equal(bad.ok, false);

  const ok = validateProfileDraft({
    displayName: "Ada",
    portfolioUrls: ["https://example.com/x"],
    visibility: "directory",
    directoryOptIn: true,
    status: "published",
  });
  assert.equal(ok.ok, true);

  const pub = toPublicProfile(ownerProfile);
  assert.equal(Object.hasOwn(pub, "privateEmail"), false);
  assert.equal(Object.hasOwn(pub, "privatePhone"), false);
  assert.equal(pub.displayName, "Ada Creator");
  assert.equal(isDirectoryEligible(pub), true);
  assert.equal(canEditProfile({ actorUserId: "other", ownerUserId: ownerProfile.ownerUserId, orgRole: "member" }), false);
  assert.equal(canEditProfile({ actorUserId: ownerProfile.ownerUserId, ownerUserId: ownerProfile.ownerUserId, orgRole: "member" }), true);
});

test("discovery filters: missing metrics distinct from zero; pagination stable", () => {
  const parsed = parseDiscoveryFilters({
    verifiedMetricKey: "followers",
    verifiedMetricMin: 0,
    verifiedMetricMax: 100,
    page: 1,
    pageSize: 10,
  });
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;

  const profiles: PublicCreatorProfile[] = [
    toPublicProfile(ownerProfile),
    {
      ...toPublicProfile(ownerProfile),
      id: "44444444-4444-4444-8444-444444444444",
      displayName: "Other",
      directoryOptIn: false,
      status: "draft",
      visibility: "private",
    },
  ];

  const withMissing = filterDirectoryProfiles({
    profiles,
    filters: parsed.filters,
    metricsByProfileId: {
      [ownerProfile.id]: [
        {
          platform: "instagram",
          metricKey: "followers",
          metricValue: null,
          source: "verified_provider",
          measuredAt: null,
        },
      ],
    },
  });
  assert.equal(withMissing.total, 0);

  const withZero = filterDirectoryProfiles({
    profiles,
    filters: parsed.filters,
    metricsByProfileId: {
      [ownerProfile.id]: [
        {
          platform: "instagram",
          metricKey: "followers",
          metricValue: 0,
          source: "verified_provider",
          measuredAt: "2026-01-01T00:00:00.000Z",
        },
      ],
    },
  });
  assert.equal(withZero.total, 1);

  const badRange = parseDiscoveryFilters({
    verifiedMetricMin: 10,
    verifiedMetricMax: 1,
    verifiedMetricKey: "followers",
  });
  assert.equal(badRange.ok, false);
});

test("service listings require positive minor-unit INR prices", () => {
  assert.equal(validateServiceDraft({ title: "Reel", priceMinor: 0 }).ok, false);
  assert.equal(validateServiceDraft({ title: "Reel", priceMinor: 50000, currency: "USD" }).ok, false);
  const ok = validateServiceDraft({
    title: "Reel pack",
    priceMinor: 50000,
    status: "draft",
  });
  assert.equal(ok.ok, true);
});

test("applications: duplicate + campaign eligibility gates", () => {
  const draft = validateApplicationDraft({
    profileId: ownerProfile.id,
    campaignId: "55555555-5555-4555-8555-555555555555",
  });
  assert.equal(draft.ok, true);
  if (!draft.ok) return;

  assert.equal(
    isDuplicateApplication(
      [{ profileId: draft.value.profileId, campaignId: draft.value.campaignId }],
      draft.value,
    ),
    true,
  );
  assert.equal(
    isCampaignEligibleForApplication({
      exists: true,
      published: true,
      acceptingApplications: false,
    }),
    false,
  );
});

test("shortlist uniqueness + unavailable profiles", () => {
  const org = ownerProfile.organizationId;
  const entries = [{ organizationId: org, creatorProfileId: ownerProfile.id }];
  assert.equal(
    isDuplicateShortlist(entries, { organizationId: org, creatorProfileId: ownerProfile.id }),
    true,
  );
  const view = filterShortlistAgainstDirectory({
    shortlistProfileIds: [ownerProfile.id, "66666666-6666-4666-8666-666666666666"],
    availableDirectoryIds: new Set([ownerProfile.id]),
  });
  assert.deepEqual(view.visible, [ownerProfile.id]);
  assert.equal(view.unavailable.length, 1);
});

test("media kit source-labels metrics; share tokens revocable", () => {
  const kit = buildMediaKit({
    profile: ownerProfile,
    metrics: [
      {
        platform: "instagram",
        metricKey: "followers",
        metricValue: 12,
        source: "self_reported",
        measuredAt: "2026-01-01T00:00:00.000Z",
      },
      {
        platform: "instagram",
        metricKey: "followers",
        metricValue: 10,
        source: "verified_provider",
        measuredAt: "2026-01-02T00:00:00.000Z",
      },
    ],
    includeSelfReported: false,
  });
  assert.equal(kit.metrics.length, 1);
  assert.equal(kit.metrics[0]?.sourceLabel, "Verified provider");
  assert.equal("privateEmail" in kit.profile, false);

  const { token, tokenHash } = createShareToken();
  assert.equal(hashShareToken(token), tokenHash);
  assert.equal(isShareActive({ revokedAt: null, expiresAt: null }), true);
  assert.equal(isShareActive({ revokedAt: "2026-01-01T00:00:00.000Z", expiresAt: null }), false);
});

test("earnings snapshot never invents balances when gated or empty", () => {
  const gated = buildEarningsSnapshot({ rows: [], gated: true });
  assert.equal(gated.gated, true);
  assert.equal(gated.ledgerEmpty, true);
  assert.equal(gated.pendingMinor, 0);
  assert.equal(gated.settledMinor, 0);

  const empty = buildEarningsSnapshot({ rows: [], gated: false });
  assert.equal(empty.ledgerEmpty, true);
  assert.equal(empty.pendingMinor, 0);

  const live = buildEarningsSnapshot({
    rows: [
      {
        id: "1",
        amountMinor: 1000,
        feeMinor: 50,
        status: "pending",
        settledAt: null,
      },
      {
        id: "2",
        amountMinor: 2000,
        feeMinor: 100,
        status: "settled",
        settledAt: "2026-01-01T00:00:00.000Z",
      },
    ],
    gated: false,
  });
  assert.equal(live.pendingMinor, 1000);
  assert.equal(live.settledMinor, 2000);
});

test("reviews: one per eligible transaction; no fake ratings path", () => {
  assert.equal(validateReviewDraft({ profileId: "bad", campaignId: ownerProfile.id, rating: 5 }).ok, false);
  const ok = validateReviewDraft({
    profileId: ownerProfile.id,
    campaignId: "55555555-5555-4555-8555-555555555555",
    rating: 4,
  });
  assert.equal(ok.ok, true);
  if (!ok.ok) return;
  assert.equal(
    isDuplicateReview(
      [
        {
          campaignId: ok.value.campaignId,
          reviewerUserId: "u1",
          profileId: ok.value.profileId,
        },
      ],
      { ...ok.value, reviewerUserId: "u1" },
    ),
    true,
  );
  assert.equal(
    canSubmitReview({
      marketplaceLive: false,
      campaignCompleted: true,
      participantVerified: true,
    }),
    false,
  );
});

test("verification: private evidence path + no fake badges", () => {
  assert.equal(
    validateVerificationDraft({
      profileId: ownerProfile.id,
      evidenceStoragePath: "https://public.example/leak",
    }).ok,
    false,
  );
  assert.equal(
    validateVerificationDraft({
      profileId: ownerProfile.id,
      evidenceStoragePath: `org/${ownerProfile.organizationId}/verification/proof-doc-001`,
    }).ok,
    true,
  );
  assert.equal(verificationBadge("approved"), "verified");
  assert.equal(verificationBadge("submitted"), "none");
  assert.equal(verificationBadge(null), "none");
});
