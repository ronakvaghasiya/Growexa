/** Regional media marketplace domain types — scaffolding only; no fabricated listings. */

export type RegionalMediaPageStatus =
  | "draft"
  | "pending_review"
  | "published"
  | "rejected"
  | "suspended"
  | "unpublished";

export type RegionalMediaVisibility = "private" | "org" | "directory" | "public";

export type RegionalMediaCategory =
  | "news"
  | "city"
  | "meme"
  | "event"
  | "entertainment"
  | "other";

export type RegionalMediaServiceStatus = "draft" | "published" | "archived";

export type RegionalMediaVerificationStatus =
  | "submitted"
  | "in_review"
  | "approved"
  | "rejected"
  | "revoked";

export type RegionalMediaSelectionStatus =
  | "draft"
  | "quoted"
  | "expired"
  | "converted"
  | "canceled";

export type RegionalMediaBookingStatus =
  | "pending_owner"
  | "accepted"
  | "rejected"
  | "canceled"
  | "completed";

export type RegionalMediaProofStatus = "submitted" | "accepted" | "rejected";

export type RegionalMediaMetricSource = "self_reported" | "verified_provider" | "admin";

export type RegionalMediaImportStatus = "preview" | "accepted" | "rejected" | "applied";

/** Public/directory DTO — never include private contact fields. */
export type PublicMediaPage = {
  id: string;
  organizationId: string;
  displayName: string;
  headline: string | null;
  bio: string | null;
  platform: string;
  handle: string;
  pageUrl: string | null;
  category: RegionalMediaCategory;
  regionIds: string[];
  visibility: RegionalMediaVisibility;
  status: RegionalMediaPageStatus;
  directoryOptIn: boolean;
  ownershipVerified: boolean;
};

export type OwnerMediaPage = {
  id: string;
  organizationId: string;
  ownerUserId: string;
  displayName: string;
  headline: string | null;
  bio: string | null;
  platform: string;
  handle: string;
  pageUrl: string | null;
  category: RegionalMediaCategory;
  regionIds: string[];
  visibility: RegionalMediaVisibility;
  status: RegionalMediaPageStatus;
  directoryOptIn: boolean;
  ownershipVerified: boolean;
  privateEmail: string | null;
  privatePhone: string | null;
  rejectionReason: string | null;
};

export type MediaServiceListing = {
  id: string;
  pageId: string;
  organizationId: string;
  title: string;
  description: string | null;
  deliverables: string[];
  priceMinor: number;
  currency: "INR";
  version: number;
  status: RegionalMediaServiceStatus;
};

export type DirectoryFilters = {
  category?: RegionalMediaCategory | string;
  regionId?: string;
  regionIds?: string[];
  platform?: string;
  q?: string;
  page?: number;
  pageSize?: number;
};

export type DirectoryPage = {
  items: PublicMediaPage[];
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
  expiresAt: string;
  lineItems: Array<{
    pageId: string;
    unitPriceMinor: number;
    unavailable: boolean;
  }>;
};

export type CampaignReportRow = {
  id: string;
  organizationId: string;
  metricKey: string;
  metricValue: number | null;
  source: RegionalMediaMetricSource;
  notes: string | null;
};
