export type ApplicationDraftInput = {
  profileId: string;
  campaignId: string;
  pitch?: string | null;
  proposedPriceMinor?: number | null;
};

export type ApplicationValidationResult =
  | {
      ok: true;
      value: {
        profileId: string;
        campaignId: string;
        pitch: string | null;
        proposedPriceMinor: number | null;
        currency: "INR";
      };
    }
  | { ok: false; error: string };

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function validateApplicationDraft(input: ApplicationDraftInput): ApplicationValidationResult {
  if (typeof input.profileId !== "string" || !UUID_RE.test(input.profileId)) {
    return { ok: false, error: "invalid_profile" };
  }
  if (typeof input.campaignId !== "string" || !UUID_RE.test(input.campaignId)) {
    return { ok: false, error: "invalid_campaign" };
  }

  let pitch: string | null = null;
  if (input.pitch !== undefined && input.pitch !== null && input.pitch !== "") {
    if (typeof input.pitch !== "string" || input.pitch.trim().length > 4000) {
      return { ok: false, error: "invalid_pitch" };
    }
    pitch = input.pitch.trim();
  }

  let proposedPriceMinor: number | null = null;
  if (input.proposedPriceMinor !== undefined && input.proposedPriceMinor !== null) {
    if (!Number.isInteger(input.proposedPriceMinor) || input.proposedPriceMinor <= 0) {
      return { ok: false, error: "invalid_proposed_price" };
    }
    proposedPriceMinor = input.proposedPriceMinor;
  }

  return {
    ok: true,
    value: {
      profileId: input.profileId,
      campaignId: input.campaignId,
      pitch,
      proposedPriceMinor,
      currency: "INR",
    },
  };
}

/** Duplicate applications prevented by unique (profile_id, campaign_id). */
export function isDuplicateApplication(
  existing: Array<{ profileId: string; campaignId: string }>,
  draft: { profileId: string; campaignId: string },
): boolean {
  return existing.some(
    (row) => row.profileId === draft.profileId && row.campaignId === draft.campaignId,
  );
}

export type CampaignEligibility = {
  exists: boolean;
  published: boolean;
  acceptingApplications: boolean;
};

export function isCampaignEligibleForApplication(campaign: CampaignEligibility | null): boolean {
  if (!campaign) return false;
  return campaign.exists && campaign.published && campaign.acceptingApplications;
}
