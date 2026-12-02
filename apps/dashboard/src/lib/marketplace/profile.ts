import type {
  MarketplaceProfileStatus,
  MarketplaceVisibility,
  OwnerCreatorProfile,
  PublicCreatorProfile,
} from "./types";

const URL_RE = /^https:\/\/[^\s]{3,500}$/i;

export type ProfileDraftInput = {
  displayName: string;
  headline?: string | null;
  bio?: string | null;
  niche?: string | null;
  region?: string | null;
  languageCodes?: string[];
  categoryId?: string | null;
  platforms?: string[];
  portfolioUrls?: string[];
  privateEmail?: string | null;
  privatePhone?: string | null;
  visibility?: MarketplaceVisibility;
  directoryOptIn?: boolean;
  status?: MarketplaceProfileStatus;
};

export type ProfileValidationResult =
  | { ok: true; value: ProfileDraftInput }
  | { ok: false; error: string };

/** `undefined` input → null (optional omitted). Invalid shape → undefined (error). */
function cleanOptionalText(value: unknown, max: number): string | null | undefined {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string") return undefined;
  const t = value.trim();
  if (t.length < 1 || t.length > max) return undefined;
  return t;
}

function cleanStringArray(value: unknown, maxItems: number, maxLen: number): string[] | undefined {
  if (value === undefined) return undefined;
  if (!Array.isArray(value)) return undefined;
  if (value.length > maxItems) return undefined;
  const out: string[] = [];
  for (const item of value) {
    if (typeof item !== "string") return undefined;
    const t = item.trim();
    if (t.length < 1 || t.length > maxLen) return undefined;
    out.push(t);
  }
  return out;
}

export function validateProfileDraft(input: ProfileDraftInput): ProfileValidationResult {
  if (typeof input.displayName !== "string") return { ok: false, error: "invalid_display_name" };
  const displayName = input.displayName.trim();
  if (displayName.length < 1 || displayName.length > 160) {
    return { ok: false, error: "invalid_display_name" };
  }

  const headline = cleanOptionalText(input.headline, 200);
  if (headline === undefined) return { ok: false, error: "invalid_headline" };
  const bio = cleanOptionalText(input.bio, 4000);
  if (bio === undefined) return { ok: false, error: "invalid_bio" };
  const niche = cleanOptionalText(input.niche, 120);
  if (niche === undefined) return { ok: false, error: "invalid_niche" };
  const region = cleanOptionalText(input.region, 120);
  if (region === undefined) return { ok: false, error: "invalid_region" };
  const privateEmail = cleanOptionalText(input.privateEmail, 254);
  if (privateEmail === undefined) return { ok: false, error: "invalid_private_email" };
  const privatePhone = cleanOptionalText(input.privatePhone, 32);
  if (privatePhone === undefined) return { ok: false, error: "invalid_private_phone" };

  const languageCodes = cleanStringArray(input.languageCodes ?? [], 12, 16);
  if (languageCodes === undefined) return { ok: false, error: "invalid_languages" };
  const platforms = cleanStringArray(input.platforms ?? [], 12, 40);
  if (platforms === undefined) return { ok: false, error: "invalid_platforms" };
  const portfolioUrls = cleanStringArray(input.portfolioUrls ?? [], 20, 500);
  if (portfolioUrls === undefined) return { ok: false, error: "invalid_portfolio" };
  for (const url of portfolioUrls) {
    if (!URL_RE.test(url)) return { ok: false, error: "invalid_portfolio_url" };
  }

  const visibility = input.visibility ?? "private";
  if (!["private", "org", "directory", "public"].includes(visibility)) {
    return { ok: false, error: "invalid_visibility" };
  }

  const directoryOptIn = Boolean(input.directoryOptIn);
  const status = input.status ?? "draft";
  if (directoryOptIn) {
    if (visibility !== "directory" && visibility !== "public") {
      return { ok: false, error: "directory_requires_public_visibility" };
    }
    if (status !== "published") {
      return { ok: false, error: "directory_requires_published" };
    }
  }

  return {
    ok: true,
    value: {
      displayName,
      headline: headline ?? null,
      bio: bio ?? null,
      niche: niche ?? null,
      region: region ?? null,
      languageCodes,
      categoryId: input.categoryId ?? null,
      platforms,
      portfolioUrls,
      privateEmail: privateEmail ?? null,
      privatePhone: privatePhone ?? null,
      visibility,
      directoryOptIn,
      status,
    },
  };
}

/** Strip private contact for directory / media-kit public DTOs. */
export function toPublicProfile(profile: OwnerCreatorProfile): PublicCreatorProfile {
  return {
    id: profile.id,
    organizationId: profile.organizationId,
    displayName: profile.displayName,
    headline: profile.headline,
    bio: profile.bio,
    niche: profile.niche,
    region: profile.region,
    languageCodes: profile.languageCodes,
    categoryId: profile.categoryId,
    platforms: profile.platforms,
    portfolioUrls: profile.portfolioUrls,
    visibility: profile.visibility,
    status: profile.status,
    directoryOptIn: profile.directoryOptIn,
  };
}

export function canEditProfile(input: {
  actorUserId: string;
  ownerUserId: string;
  orgRole: "owner" | "admin" | "member";
}): boolean {
  return input.actorUserId === input.ownerUserId || input.orgRole === "owner" || input.orgRole === "admin";
}

export function isDirectoryEligible(profile: PublicCreatorProfile): boolean {
  return (
    profile.directoryOptIn &&
    profile.status === "published" &&
    (profile.visibility === "directory" || profile.visibility === "public")
  );
}
