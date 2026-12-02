import type { CampaignBriefStatus } from "./types";

export type BriefDraftInput = {
  requirements?: string;
  deliverablesSummary?: string;
  disclosureNotes?: string | null;
  approvalCriteria?: string | null;
  status?: CampaignBriefStatus;
};

export type BriefValidationResult =
  | {
      ok: true;
      value: {
        requirements: string;
        deliverablesSummary: string;
        disclosureNotes: string | null;
        approvalCriteria: string | null;
        status: CampaignBriefStatus;
      };
    }
  | { ok: false; error: string };

export function validateBriefDraft(input: BriefDraftInput): BriefValidationResult {
  const requirements =
    typeof input.requirements === "string" ? input.requirements.trim() : "";
  if (!requirements || requirements.length > 20000) {
    return { ok: false, error: "invalid_requirements" };
  }

  const deliverablesSummary =
    typeof input.deliverablesSummary === "string" ? input.deliverablesSummary.trim() : "";
  if (!deliverablesSummary || deliverablesSummary.length > 10000) {
    return { ok: false, error: "invalid_deliverables_summary" };
  }

  let disclosureNotes: string | null = null;
  if (
    input.disclosureNotes !== undefined &&
    input.disclosureNotes !== null &&
    input.disclosureNotes !== ""
  ) {
    if (
      typeof input.disclosureNotes !== "string" ||
      input.disclosureNotes.trim().length > 4000
    ) {
      return { ok: false, error: "invalid_disclosure" };
    }
    disclosureNotes = input.disclosureNotes.trim();
  }

  let approvalCriteria: string | null = null;
  if (
    input.approvalCriteria !== undefined &&
    input.approvalCriteria !== null &&
    input.approvalCriteria !== ""
  ) {
    if (
      typeof input.approvalCriteria !== "string" ||
      input.approvalCriteria.trim().length > 4000
    ) {
      return { ok: false, error: "invalid_approval_criteria" };
    }
    approvalCriteria = input.approvalCriteria.trim();
  }

  const status = input.status ?? "draft";
  if (!["draft", "pending_approval", "approved", "superseded"].includes(status)) {
    return { ok: false, error: "invalid_status" };
  }

  return {
    ok: true,
    value: {
      requirements,
      deliverablesSummary,
      disclosureNotes,
      approvalCriteria,
      status,
    },
  };
}

/** Participants may only see approved briefs. */
export function briefVisibleToParticipant(input: {
  briefStatus: CampaignBriefStatus;
  viewerRole: "owner" | "brand_reviewer" | "creator" | "agency_operator" | "observer";
}): boolean {
  if (input.viewerRole === "owner" || input.viewerRole === "brand_reviewer") return true;
  if (input.viewerRole === "agency_operator") return true;
  return input.briefStatus === "approved";
}

export function nextBriefVersion(existingVersions: number[]): number {
  if (!existingVersions.length) return 1;
  return Math.max(...existingVersions) + 1;
}

export function canEditBrief(input: {
  briefStatus: CampaignBriefStatus;
  orgRole: "owner" | "admin" | "member";
}): boolean {
  if (input.orgRole === "member") return false;
  return input.briefStatus === "draft" || input.briefStatus === "pending_approval";
}
