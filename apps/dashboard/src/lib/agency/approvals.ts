import { canPerform } from "./permissions";
import type {
  AgencyApprovalRequest,
  AgencyApprovalStatus,
  AgencyTeamRole,
} from "./types";

export function validateApprovalRequest(input: {
  title: string;
  assetRef?: string | null;
  version?: number;
}): { ok: true } | { ok: false; error: string } {
  const title = input.title.trim();
  if (title.length < 1 || title.length > 200) {
    return { ok: false, error: "invalid_title" };
  }
  if (input.assetRef != null) {
    const ref = input.assetRef.trim();
    if (ref.length < 1 || ref.length > 500) {
      return { ok: false, error: "invalid_asset_ref" };
    }
  }
  if (input.version != null && (!Number.isInteger(input.version) || input.version < 1)) {
    return { ok: false, error: "invalid_version" };
  }
  return { ok: true };
}

export function canDecideApproval(input: {
  role: AgencyTeamRole | null;
  linkActive: boolean;
  permissionRevoked: boolean;
  reviewerUserId: string | null;
  actorUserId: string;
}): boolean {
  if (
    !canPerform({
      role: input.role,
      action: "client:approve",
      linkActive: input.linkActive,
      permissionRevoked: input.permissionRevoked,
    })
  ) {
    return false;
  }
  if (input.reviewerUserId && input.reviewerUserId !== input.actorUserId) {
    return false;
  }
  return true;
}

export function decideApproval(
  request: AgencyApprovalRequest,
  decision: Extract<AgencyApprovalStatus, "approved" | "rejected" | "canceled">,
):
  | { ok: true; request: AgencyApprovalRequest; decisionVersion: number }
  | { ok: false; error: string } {
  if (request.status !== "pending") {
    return { ok: false, error: "not_pending" };
  }
  return {
    ok: true,
    request: { ...request, status: decision },
    decisionVersion: request.version,
  };
}

export function supersedeApproval(
  request: AgencyApprovalRequest,
): AgencyApprovalRequest {
  return {
    ...request,
    status: "superseded",
    version: request.version + 1,
  };
}
