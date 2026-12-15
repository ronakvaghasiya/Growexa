/** Creator marketplace domain types — scaffolding only; no fabricated listings. */

export type MarketplaceProfileStatus =
  | "draft"
  | "pending_review"
  | "published"
  | "rejected"
  | "suspended";

export type MarketplaceVisibility = "private" | "org" | "directory" | "public";

export type MarketplaceServiceStatus = "draft" | "published" | "archived";

export type MarketplaceApplicationStatus =
  | "submitted"
  | "withdrawn"
  | "accepted"
  | "rejected";

export type MarketplaceVerificationStatus =
  | "submitted"
  | "in_review"
  | "approved"
  | "rejected";

export type MarketplaceEarningsStatus = "pending" | "settled" | "failed" | "canceled";

export type MarketplaceReviewStatus = "pending" | "published" | "rejected" | "reported";

export type MarketplaceMetricSource = "self_reported" | "verified_provider" | "admin";

/** Public/directory DTO — never include private contact fields. */
export type PublicCreatorProfile = {
  id: string;
  organizationId: string;
  displayName: string;
  headline: string | null;
  bio: string | null;
  niche: string | null;
  region: string | null;
  languageCodes: string[];
  categoryId: string | null;
  platforms: string[];
  portfolioUrls: string[];
  visibility: MarketplaceVisibility;
  status: MarketplaceProfileStatus;
  directoryOptIn: boolean;
};

export type OwnerCreatorProfile = {
  id: string;
  organizationId: string;
  ownerUserId: string;
  displayName: string;
  headline: string | null;
  bio: string | null;
  niche: string | null;
  region: string | null;
  languageCodes: string[];
  categoryId: string | null;
  platforms: string[];
  portfolioUrls: string[];
  visibility: MarketplaceVisibility;
  status: MarketplaceProfileStatus;
  directoryOptIn: boolean;
  privateEmail: string | null;
  privatePhone: string | null;
  rejectionReason: string | null;
};

export type CreatorMetric = {
  platform: string;
  metricKey: string;
  /** null = missing (distinct from zero) */
  metricValue: number | null;
  source: MarketplaceMetricSource;
  measuredAt: string | null;
};

export type MarketplaceServiceListing = {
  id: string;
  profileId: string;
  organizationId: string;
  title: string;
  description: string | null;
  deliverables: string[];
  priceMinor: number;
  currency: "INR";
  availabilityNote: string | null;
  status: MarketplaceServiceStatus;
};

export type DiscoverySort = "id" | "updated_desc" | "name_asc" | "published_desc";

export type DiscoveryFilters = {
  categoryId?: string;
  region?: string;
  language?: string;
  platform?: string;
  /** Inclusive range; only applied when metric is verified and non-null */
  verifiedMetricKey?: string;
  verifiedMetricMin?: number;
  verifiedMetricMax?: number;
  page?: number;
  pageSize?: number;
  q?: string;
  sort?: DiscoverySort;
};

export type DiscoveryPage = {
  items: PublicCreatorProfile[];
  page: number;
  pageSize: number;
  total: number;
  /** Honest empty when marketplace gated or no opted-in profiles */
  emptyReason: "gated" | "none" | null;
};

export type EarningsSnapshot = {
  pendingMinor: number;
  settledMinor: number;
  currency: "INR";
  rows: Array<{
    id: string;
    amountMinor: number;
    feeMinor: number;
    status: MarketplaceEarningsStatus;
    settledAt: string | null;
  }>;
  /** Always true until settlement provider approved — never invent balances */
  ledgerEmpty: boolean;
  gated: boolean;
};
