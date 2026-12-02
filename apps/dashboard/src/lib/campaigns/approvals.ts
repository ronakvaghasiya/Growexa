import { canTransitionSubmission } from "./transitions";
import type { CampaignSubmissionStatus } from "./types";

export type ReviewDecisionInput = {
  fromStatus: CampaignSubmissionStatus;
  toStatus: CampaignSubmissionStatus;
  reason?: string | null;
  reviewerRole: "owner" | "admin" | "member" | "brand_reviewer";
};

export function prepareSubmissionReview(input: ReviewDecisionInput):
  | {
      ok: true;
      value: {
        fromStatus: CampaignSubmissionStatus;
        toStatus: CampaignSubmissionStatus;
        reason: string | null;
      };
    }
  | { ok: false; error: string } {
  const authorized =
    input.reviewerRole === "owner" ||
    input.reviewerRole === "admin" ||
    input.reviewerRole === "brand_reviewer";
  if (!authorized) return { ok: false, error: "forbidden" };

  if (!canTransitionSubmission(input.fromStatus, input.toStatus)) {
    return { ok: false, error: "invalid_transition" };
  }

  const needsReason =
    input.toStatus === "rejected" || input.toStatus === "revision_requested";
  let reason: string | null = null;
  if (needsReason) {
    if (typeof input.reason !== "string" || !input.reason.trim()) {
      return { ok: false, error: "reason_required" };
    }
    if (input.reason.trim().length > 2000) return { ok: false, error: "invalid_reason" };
    reason = input.reason.trim();
  } else if (input.reason !== undefined && input.reason !== null && input.reason !== "") {
    if (typeof input.reason !== "string" || input.reason.trim().length > 2000) {
      return { ok: false, error: "invalid_reason" };
    }
    reason = input.reason.trim();
  }

  return {
    ok: true,
    value: {
      fromStatus: input.fromStatus,
      toStatus: input.toStatus,
      reason,
    },
  };
}

export function validateSubmissionDraft(input: {
  contentUrl?: string | null;
  notes?: string | null;
}):
  | { ok: true; value: { contentUrl: string | null; notes: string | null } }
  | { ok: false; error: string } {
  let contentUrl: string | null = null;
  if (input.contentUrl !== undefined && input.contentUrl !== null && input.contentUrl !== "") {
    if (typeof input.contentUrl !== "string" || !/^https:\/\//.test(input.contentUrl)) {
      return { ok: false, error: "invalid_content_url" };
    }
    contentUrl = input.contentUrl.trim();
  }

  let notes: string | null = null;
  if (input.notes !== undefined && input.notes !== null && input.notes !== "") {
    if (typeof input.notes !== "string" || input.notes.trim().length > 4000) {
      return { ok: false, error: "invalid_notes" };
    }
    notes = input.notes.trim();
  }

  if (!contentUrl && !notes) return { ok: false, error: "empty_submission" };

  return { ok: true, value: { contentUrl, notes } };
}
