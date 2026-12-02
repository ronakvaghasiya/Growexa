import { canTransitionDeliverable } from "./transitions";
import type { CampaignDeliverableStatus } from "./types";

export type DeliverableDraftInput = {
  title?: string;
  description?: string | null;
  dueAt?: string | null;
};

export function validateDeliverableDraft(input: DeliverableDraftInput):
  | {
      ok: true;
      value: { title: string; description: string | null; dueAt: string | null };
    }
  | { ok: false; error: string } {
  const title = typeof input.title === "string" ? input.title.trim() : "";
  if (!title || title.length > 200) return { ok: false, error: "invalid_title" };

  let description: string | null = null;
  if (input.description !== undefined && input.description !== null && input.description !== "") {
    if (typeof input.description !== "string" || input.description.trim().length > 4000) {
      return { ok: false, error: "invalid_description" };
    }
    description = input.description.trim();
  }

  let dueAt: string | null = null;
  if (input.dueAt !== undefined && input.dueAt !== null && input.dueAt !== "") {
    if (typeof input.dueAt !== "string" || !Number.isFinite(Date.parse(input.dueAt))) {
      return { ok: false, error: "invalid_due_at" };
    }
    dueAt = new Date(input.dueAt).toISOString();
  }

  return { ok: true, value: { title, description, dueAt } };
}

export function isDeliverableOverdue(input: {
  status: CampaignDeliverableStatus;
  dueAt: string | null;
  now?: Date;
}): boolean {
  if (!input.dueAt) return false;
  if (input.status === "approved" || input.status === "canceled") return false;
  const due = Date.parse(input.dueAt);
  if (!Number.isFinite(due)) return false;
  return due < (input.now ?? new Date()).getTime();
}

export function resolveDeliverableStatus(input: {
  status: CampaignDeliverableStatus;
  dueAt: string | null;
  now?: Date;
}): CampaignDeliverableStatus {
  if (isDeliverableOverdue(input) && input.status !== "overdue") {
    if (canTransitionDeliverable(input.status, "overdue")) return "overdue";
  }
  return input.status;
}

export function canAccessDeliverable(input: {
  actorOrgId: string;
  deliverableOrgId: string;
  isParticipant: boolean;
}): boolean {
  if (input.actorOrgId !== input.deliverableOrgId) return false;
  return input.isParticipant;
}

export function nextSubmissionVersion(existingVersions: number[]): number {
  if (!existingVersions.length) return 1;
  return Math.max(...existingVersions) + 1;
}
