export type ReviewDraftInput = {
  profileId: string;
  campaignId: string;
  rating: number;
  body?: string | null;
};

export type ReviewValidationResult =
  | {
      ok: true;
      value: {
        profileId: string;
        campaignId: string;
        rating: number;
        body: string | null;
      };
    }
  | { ok: false; error: string };

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function validateReviewDraft(input: ReviewDraftInput): ReviewValidationResult {
  if (!UUID_RE.test(input.profileId)) return { ok: false, error: "invalid_profile" };
  if (!UUID_RE.test(input.campaignId)) return { ok: false, error: "invalid_campaign" };
  if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) {
    return { ok: false, error: "invalid_rating" };
  }

  let body: string | null = null;
  if (input.body !== undefined && input.body !== null && input.body !== "") {
    if (typeof input.body !== "string" || input.body.trim().length > 2000) {
      return { ok: false, error: "invalid_body" };
    }
    body = input.body.trim();
  }

  return {
    ok: true,
    value: {
      profileId: input.profileId,
      campaignId: input.campaignId,
      rating: input.rating,
      body,
    },
  };
}

export function isDuplicateReview(
  existing: Array<{ campaignId: string; reviewerUserId: string; profileId: string }>,
  next: { campaignId: string; reviewerUserId: string; profileId: string },
): boolean {
  return existing.some(
    (row) =>
      row.campaignId === next.campaignId &&
      row.reviewerUserId === next.reviewerUserId &&
      row.profileId === next.profileId,
  );
}

/** Only verified completed campaign participants may review — scaffolding check. */
export function canSubmitReview(input: {
  campaignCompleted: boolean;
  participantVerified: boolean;
  marketplaceLive: boolean;
}): boolean {
  return input.marketplaceLive && input.campaignCompleted && input.participantVerified;
}
