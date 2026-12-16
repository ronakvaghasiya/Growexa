import { isFeatureEnabled } from "../feature-flags";
import {
  assertApplicationsAllowed,
  assertMarketplaceLive,
  evaluateMarketplaceGates,
  type MarketplaceGateStatus,
} from "./gates";
import {
  filterDirectoryProfiles,
  parseDiscoveryFilters,
  type ParsedDiscoveryFilters,
} from "./filters";
import { buildEarningsSnapshot, type LedgerRow } from "./earnings";
import { buildMediaKit } from "./media-kit";
import { validateProfileDraft, canEditProfile, toPublicProfile } from "./profile";
import { validateServiceDraft } from "./services";
import {
  isCampaignEligibleForApplication,
  isDuplicateApplication,
  validateApplicationDraft,
} from "./applications";
import { filterShortlistAgainstDirectory, isDuplicateShortlist, validateShortlistMutation } from "./shortlist";
import { canSubmitReview, isDuplicateReview, validateReviewDraft } from "./reviews";
import { validateVerificationDraft, verificationBadge } from "./verification";
import type {
  DiscoveryFilters,
  DiscoveryPage,
  EarningsSnapshot,
  OwnerCreatorProfile,
  PublicCreatorProfile,
} from "./types";

export function getMarketplaceGates(): MarketplaceGateStatus {
  return evaluateMarketplaceGates({
    marketplaceLive: isFeatureEnabled("marketplaceLive"),
    marketplaceReads: isFeatureEnabled("marketplaceReadsLive"),
    localCatalogWrites: isFeatureEnabled("localCatalogWrites"),
  });
}

/**
 * Discovery directory — reads when marketplaceReadsLive; mutations stay on marketplaceLive.
 * Empty store returns honest empty (no fabricated creators).
 */
export function discoverCreators(input: {
  filters: DiscoveryFilters;
  profiles?: PublicCreatorProfile[];
}): DiscoveryPage | { error: string } {
  const gates = getMarketplaceGates();
  const parsed = parseDiscoveryFilters(input.filters);
  if (!parsed.ok) return { error: parsed.error };

  if (!gates.directoryReadAllowed) {
    return emptyDiscovery(parsed.filters, "gated");
  }

  const store = input.profiles ?? [];
  const { items, total } = filterDirectoryProfiles({
    profiles: store,
    filters: parsed.filters,
  });

  return {
    items,
    page: parsed.filters.page,
    pageSize: parsed.filters.pageSize,
    total,
    emptyReason: total === 0 ? "none" : null,
  };
}

function emptyDiscovery(
  filters: ParsedDiscoveryFilters,
  emptyReason: "gated" | "none",
): DiscoveryPage {
  return {
    items: [],
    page: filters.page,
    pageSize: filters.pageSize,
    total: 0,
    emptyReason,
  };
}

export function prepareProfileUpdate(input: {
  actorUserId: string;
  ownerUserId: string;
  orgRole: "owner" | "admin" | "member";
  draft: Parameters<typeof validateProfileDraft>[0];
}) {
  const gates = getMarketplaceGates();
  try {
    assertMarketplaceLive(gates);
  } catch {
    return { ok: false as const, error: "marketplace_gated" };
  }
  if (!canEditProfile(input)) return { ok: false as const, error: "forbidden" };
  const validated = validateProfileDraft(input.draft);
  if (!validated.ok) return { ok: false as const, error: validated.error };
  return { ok: true as const, value: validated.value };
}

export function prepareServiceUpsert(input: {
  draft: Parameters<typeof validateServiceDraft>[0];
}) {
  const gates = getMarketplaceGates();
  if (!gates.servicesAllowed) {
    return { ok: false as const, error: "marketplace_gated" };
  }
  const validated = validateServiceDraft(input.draft);
  if (!validated.ok) return { ok: false as const, error: validated.error };
  return { ok: true as const, value: validated.value };
}

export function prepareApplication(input: {
  draft: Parameters<typeof validateApplicationDraft>[0];
  existing: Array<{ profileId: string; campaignId: string }>;
  campaign: Parameters<typeof isCampaignEligibleForApplication>[0];
  /** Local draft path — allows apply to org-owned draft campaigns without commercial publish */
  allowLocalDraft?: boolean;
}) {
  const gates = getMarketplaceGates();
  try {
    assertApplicationsAllowed(gates);
  } catch {
    return { ok: false as const, error: "marketplace_applications_gated" };
  }
  const validated = validateApplicationDraft(input.draft);
  if (!validated.ok) return { ok: false as const, error: validated.error };
  const commercialOk = isCampaignEligibleForApplication(input.campaign);
  const localOk =
    Boolean(input.allowLocalDraft) &&
    gates.localApplicationsAllowed &&
    Boolean(input.campaign?.exists);
  if (!commercialOk && !localOk) {
    return { ok: false as const, error: "campaign_ineligible" };
  }
  if (isDuplicateApplication(input.existing, validated.value)) {
    return { ok: false as const, error: "duplicate_application" };
  }
  return {
    ok: true as const,
    value: validated.value,
    commercialLive: gates.marketplaceLiveFlag && commercialOk,
  };
}

export function prepareShortlistAdd(input: {
  organizationId: string;
  creatorProfileId: string;
  existing: Array<{ organizationId: string; creatorProfileId: string }>;
  directoryIds: Set<string>;
}) {
  const gates = getMarketplaceGates();
  if (!gates.shortlistAllowed) {
    return { ok: false as const, error: "marketplace_gated" };
  }
  const validated = validateShortlistMutation(input);
  if (!validated.ok) return { ok: false as const, error: validated.error };
  if (
    isDuplicateShortlist(input.existing, {
      organizationId: input.organizationId,
      creatorProfileId: input.creatorProfileId,
    })
  ) {
    return { ok: false as const, error: "duplicate_shortlist" };
  }
  if (!input.directoryIds.has(input.creatorProfileId)) {
    return { ok: false as const, error: "profile_unavailable" };
  }
  return { ok: true as const };
}

export function resolveShortlistView(input: {
  shortlistProfileIds: string[];
  directoryIds: Set<string>;
}) {
  return filterShortlistAgainstDirectory({
    shortlistProfileIds: input.shortlistProfileIds,
    availableDirectoryIds: input.directoryIds,
  });
}

export function getOwnerEarnings(input?: { rows?: LedgerRow[] }): EarningsSnapshot {
  const gates = getMarketplaceGates();
  if (!gates.settlementLiveAllowed) {
    return buildEarningsSnapshot({ rows: [], gated: true });
  }
  return buildEarningsSnapshot({ rows: input?.rows ?? [], gated: false });
}

export function prepareReview(input: {
  draft: Parameters<typeof validateReviewDraft>[0];
  reviewerUserId: string;
  existing: Array<{ campaignId: string; reviewerUserId: string; profileId: string }>;
  campaignCompleted: boolean;
  participantVerified: boolean;
}) {
  const gates = getMarketplaceGates();
  if (
    !canSubmitReview({
      marketplaceLive: gates.marketplaceLiveFlag,
      campaignCompleted: input.campaignCompleted,
      participantVerified: input.participantVerified,
    })
  ) {
    return { ok: false as const, error: "review_gated" };
  }
  const validated = validateReviewDraft(input.draft);
  if (!validated.ok) return { ok: false as const, error: validated.error };
  if (
    isDuplicateReview(input.existing, {
      ...validated.value,
      reviewerUserId: input.reviewerUserId,
    })
  ) {
    return { ok: false as const, error: "duplicate_review" };
  }
  return { ok: true as const, value: validated.value };
}

export function prepareVerification(input: {
  draft: Parameters<typeof validateVerificationDraft>[0];
}) {
  const gates = getMarketplaceGates();
  try {
    assertMarketplaceLive(gates);
  } catch {
    return { ok: false as const, error: "marketplace_gated" };
  }
  const validated = validateVerificationDraft(input.draft);
  if (!validated.ok) return { ok: false as const, error: validated.error };
  return { ok: true as const, value: validated.value };
}

export function publicMediaKitFromOwner(input: {
  profile: OwnerCreatorProfile;
  metrics: Parameters<typeof buildMediaKit>[0]["metrics"];
}) {
  return buildMediaKit({
    profile: input.profile,
    metrics: input.metrics,
    includeSelfReported: false,
  });
}

export function ownerProfilePublicView(profile: OwnerCreatorProfile): PublicCreatorProfile {
  return toPublicProfile(profile);
}

export { verificationBadge };
