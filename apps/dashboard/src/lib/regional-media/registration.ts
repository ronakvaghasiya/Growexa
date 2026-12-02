import { isRegionalMediaCategory } from "./categories";
import { validateRegionIds } from "./regions";
import type {
  OwnerMediaPage,
  PublicMediaPage,
  RegionalMediaCategory,
  RegionalMediaPageStatus,
  RegionalMediaVisibility,
} from "./types";

const HANDLE_RE = /^[a-z0-9._-]{2,64}$/;
const HTTPS_RE = /^https:\/\/[^\s]{3,500}$/i;
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type RegistrationDraftInput = {
  displayName: string;
  headline?: string | null;
  bio?: string | null;
  platform: string;
  handle: string;
  pageUrl?: string | null;
  category?: RegionalMediaCategory | string;
  regionIds?: string[];
  privateEmail?: string | null;
  privatePhone?: string | null;
  visibility?: RegionalMediaVisibility;
  directoryOptIn?: boolean;
  status?: RegionalMediaPageStatus;
};

export type RegistrationValidationResult =
  | {
      ok: true;
      value: {
        displayName: string;
        headline: string | null;
        bio: string | null;
        platform: string;
        handle: string;
        pageUrl: string | null;
        category: RegionalMediaCategory;
        regionIds: string[];
        privateEmail: string | null;
        privatePhone: string | null;
        visibility: RegionalMediaVisibility;
        directoryOptIn: boolean;
        /** New registrations stay unpublished until review */
        status: "draft" | "pending_review";
      };
    }
  | { ok: false; error: string };

export function normalizeHandle(handle: string): string {
  return handle.trim().toLowerCase().replace(/^@/, "");
}

export function validateRegistrationDraft(
  input: RegistrationDraftInput,
): RegistrationValidationResult {
  if (typeof input.displayName !== "string") return { ok: false, error: "invalid_display_name" };
  const displayName = input.displayName.trim();
  if (displayName.length < 1 || displayName.length > 160) {
    return { ok: false, error: "invalid_display_name" };
  }

  if (typeof input.platform !== "string") return { ok: false, error: "invalid_platform" };
  const platform = input.platform.trim().toLowerCase();
  if (platform.length < 1 || platform.length > 40) return { ok: false, error: "invalid_platform" };

  if (typeof input.handle !== "string") return { ok: false, error: "invalid_handle" };
  const handle = normalizeHandle(input.handle);
  if (!HANDLE_RE.test(handle)) return { ok: false, error: "invalid_handle" };

  let pageUrl: string | null = null;
  if (input.pageUrl !== undefined && input.pageUrl !== null && input.pageUrl !== "") {
    if (typeof input.pageUrl !== "string" || !HTTPS_RE.test(input.pageUrl.trim())) {
      return { ok: false, error: "invalid_page_url" };
    }
    pageUrl = input.pageUrl.trim();
  }

  const category =
    input.category === undefined || input.category === null || input.category === ""
      ? "other"
      : input.category;
  if (!isRegionalMediaCategory(category)) return { ok: false, error: "invalid_category" };

  const regions = validateRegionIds(input.regionIds);
  if (!regions.ok) return regions;

  let headline: string | null = null;
  if (input.headline !== undefined && input.headline !== null && input.headline !== "") {
    if (typeof input.headline !== "string" || input.headline.trim().length > 200) {
      return { ok: false, error: "invalid_headline" };
    }
    headline = input.headline.trim();
  }

  let bio: string | null = null;
  if (input.bio !== undefined && input.bio !== null && input.bio !== "") {
    if (typeof input.bio !== "string" || input.bio.trim().length > 4000) {
      return { ok: false, error: "invalid_bio" };
    }
    bio = input.bio.trim();
  }

  let privateEmail: string | null = null;
  if (input.privateEmail !== undefined && input.privateEmail !== null && input.privateEmail !== "") {
    if (typeof input.privateEmail !== "string" || input.privateEmail.trim().length > 254) {
      return { ok: false, error: "invalid_private_email" };
    }
    privateEmail = input.privateEmail.trim();
  }

  let privatePhone: string | null = null;
  if (input.privatePhone !== undefined && input.privatePhone !== null && input.privatePhone !== "") {
    if (typeof input.privatePhone !== "string" || input.privatePhone.trim().length > 32) {
      return { ok: false, error: "invalid_private_phone" };
    }
    privatePhone = input.privatePhone.trim();
  }

  const visibility = input.visibility ?? "private";
  if (!["private", "org", "directory", "public"].includes(visibility)) {
    return { ok: false, error: "invalid_visibility" };
  }

  // New registrations never publish until ownership review
  const requested = input.status ?? "draft";
  if (requested === "published" || requested === "suspended" || requested === "unpublished") {
    return { ok: false, error: "unpublished_until_review" };
  }
  const status: "draft" | "pending_review" =
    requested === "pending_review" ? "pending_review" : "draft";

  // Directory opt-in blocked until verified+published (enforced at publish time)
  const directoryOptIn = false;

  return {
    ok: true,
    value: {
      displayName,
      headline,
      bio,
      platform,
      handle,
      pageUrl,
      category,
      regionIds: regions.regionIds,
      privateEmail,
      privatePhone,
      visibility: visibility === "directory" || visibility === "public" ? "private" : visibility,
      directoryOptIn,
      status,
    },
  };
}

export function isDuplicateHandle(
  existing: Array<{ platform: string; handle: string }>,
  candidate: { platform: string; handle: string },
): boolean {
  const p = candidate.platform.toLowerCase();
  const h = normalizeHandle(candidate.handle);
  return existing.some(
    (e) => e.platform.toLowerCase() === p && normalizeHandle(e.handle) === h,
  );
}

export function toPublicMediaPage(page: OwnerMediaPage): PublicMediaPage {
  return {
    id: page.id,
    organizationId: page.organizationId,
    displayName: page.displayName,
    headline: page.headline,
    bio: page.bio,
    platform: page.platform,
    handle: page.handle,
    pageUrl: page.pageUrl,
    category: page.category,
    regionIds: page.regionIds,
    visibility: page.visibility,
    status: page.status,
    directoryOptIn: page.directoryOptIn,
    ownershipVerified: page.ownershipVerified,
  };
}

export function canEditMediaPage(input: {
  actorUserId: string;
  ownerUserId: string;
  orgRole: "owner" | "admin" | "member";
}): boolean {
  if (input.actorUserId === input.ownerUserId) return true;
  return input.orgRole === "owner" || input.orgRole === "admin";
}

export function isDirectoryEligible(page: PublicMediaPage): boolean {
  return (
    page.directoryOptIn &&
    page.status === "published" &&
    page.ownershipVerified &&
    (page.visibility === "directory" || page.visibility === "public")
  );
}

export function isValidUuid(value: string): boolean {
  return UUID_RE.test(value);
}
