import { canTransitionApplication } from "./transitions";
import type { CampaignApplicationStatus } from "./types";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type ApplicationDecisionInput = {
  applicationId: string;
  fromStatus: CampaignApplicationStatus;
  toStatus: CampaignApplicationStatus;
  reason?: string | null;
};

export function isDuplicateApplication(
  existing: Array<{ campaignId: string; creatorProfileId: string }>,
  draft: { campaignId: string; creatorProfileId: string },
): boolean {
  return existing.some(
    (row) =>
      row.campaignId === draft.campaignId && row.creatorProfileId === draft.creatorProfileId,
  );
}

export function prepareApplicationDecision(input: ApplicationDecisionInput):
  | {
      ok: true;
      value: {
        applicationId: string;
        fromStatus: CampaignApplicationStatus;
        toStatus: CampaignApplicationStatus;
        reason: string | null;
      };
    }
  | { ok: false; error: string } {
  if (typeof input.applicationId !== "string" || !UUID_RE.test(input.applicationId)) {
    return { ok: false, error: "invalid_application" };
  }
  if (!canTransitionApplication(input.fromStatus, input.toStatus)) {
    return { ok: false, error: "invalid_transition" };
  }

  let reason: string | null = null;
  if (input.toStatus === "rejected") {
    if (typeof input.reason !== "string" || !input.reason.trim()) {
      return { ok: false, error: "rejection_reason_required" };
    }
    if (input.reason.trim().length > 1000) {
      return { ok: false, error: "invalid_reason" };
    }
    reason = input.reason.trim();
  } else if (input.reason !== undefined && input.reason !== null && input.reason !== "") {
    if (typeof input.reason !== "string" || input.reason.trim().length > 1000) {
      return { ok: false, error: "invalid_reason" };
    }
    reason = input.reason.trim();
  }

  return {
    ok: true,
    value: {
      applicationId: input.applicationId,
      fromStatus: input.fromStatus,
      toStatus: input.toStatus,
      reason,
    },
  };
}

/** Atomic accept: only one accepted transition; no re-accept. */
export function canAcceptApplication(input: {
  fromStatus: CampaignApplicationStatus;
  alreadyAcceptedForCampaign: boolean;
}): boolean {
  if (input.alreadyAcceptedForCampaign) return false;
  return canTransitionApplication(input.fromStatus, "accepted");
}
