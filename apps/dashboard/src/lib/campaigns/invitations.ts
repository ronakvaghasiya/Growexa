const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type InvitationDraftInput = {
  campaignId: string;
  creatorProfileId: string;
  message?: string | null;
  expiresAt?: string | null;
};

export type InvitationValidationResult =
  | {
      ok: true;
      value: {
        campaignId: string;
        creatorProfileId: string;
        message: string | null;
        expiresAt: string | null;
      };
    }
  | { ok: false; error: string };

export type CreatorOptIn = {
  profileId: string;
  directoryOptIn: boolean;
  status: string;
};

/** Only opted-in published creators; no unsolicited bulk. */
export function canInviteCreator(creator: CreatorOptIn | null): boolean {
  if (!creator) return false;
  return creator.directoryOptIn && creator.status === "published";
}

export function isDuplicateInvitation(
  existing: Array<{ campaignId: string; creatorProfileId: string }>,
  draft: { campaignId: string; creatorProfileId: string },
): boolean {
  return existing.some(
    (row) =>
      row.campaignId === draft.campaignId && row.creatorProfileId === draft.creatorProfileId,
  );
}

const INVITE_RATE_LIMIT = 20;

export function isInviteRateLimited(input: {
  recentInviteCount: number;
  limit?: number;
}): boolean {
  const limit = input.limit ?? INVITE_RATE_LIMIT;
  return input.recentInviteCount >= limit;
}

export function validateInvitationDraft(
  input: InvitationDraftInput,
): InvitationValidationResult {
  if (typeof input.campaignId !== "string" || !UUID_RE.test(input.campaignId)) {
    return { ok: false, error: "invalid_campaign" };
  }
  if (typeof input.creatorProfileId !== "string" || !UUID_RE.test(input.creatorProfileId)) {
    return { ok: false, error: "invalid_creator_profile" };
  }

  let message: string | null = null;
  if (input.message !== undefined && input.message !== null && input.message !== "") {
    if (typeof input.message !== "string" || input.message.trim().length > 2000) {
      return { ok: false, error: "invalid_message" };
    }
    message = input.message.trim();
  }

  let expiresAt: string | null = null;
  if (input.expiresAt !== undefined && input.expiresAt !== null && input.expiresAt !== "") {
    if (typeof input.expiresAt !== "string" || !Number.isFinite(Date.parse(input.expiresAt))) {
      return { ok: false, error: "invalid_expires_at" };
    }
    expiresAt = new Date(input.expiresAt).toISOString();
  }

  return {
    ok: true,
    value: {
      campaignId: input.campaignId,
      creatorProfileId: input.creatorProfileId,
      message,
      expiresAt,
    },
  };
}
