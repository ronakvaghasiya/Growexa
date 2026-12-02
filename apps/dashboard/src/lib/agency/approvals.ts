import type { OrgMemberRole, SelfServeRole } from "@growexa/auth";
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
  clientOrganizationId?: string;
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
  if (input.clientOrganizationId != null) {
    const id = input.clientOrganizationId.trim();
    if (!id) return { ok: false, error: "invalid_input" };
  }
  return { ok: true };
}

/** Server-side gate for create — agency workspace + org:manage equivalent. */
export function authorizeApprovalCreate(input: {
  orgType: SelfServeRole | string;
  orgRole: OrgMemberRole | string;
  canManageOrg: boolean;
}): { ok: true } | { ok: false; error: "forbidden" | "not_agency_workspace" } {
  if (input.orgType !== "agency") {
    return { ok: false, error: "not_agency_workspace" };
  }
  if (!input.canManageOrg) {
    return { ok: false, error: "forbidden" };
  }
  if (input.orgRole !== "owner" && input.orgRole !== "admin") {
    return { ok: false, error: "forbidden" };
  }
  return { ok: true };
}

/** Cross-tenant denial — request must belong to active agency workspace. */
export function assertApprovalBelongsToAgency(
  request: AgencyApprovalRequest,
  agencyOrganizationId: string,
): { ok: true } | { ok: false; error: "forbidden" } {
  if (request.agencyOrganizationId !== agencyOrganizationId) {
    return { ok: false, error: "forbidden" };
  }
  return { ok: true };
}

export function validateApprovalDecision(
  decision: string,
): { ok: true; decision: "approved" | "rejected" | "canceled" } | { ok: false; error: string } {
  if (decision === "approved" || decision === "rejected" || decision === "canceled") {
    return { ok: true, decision };
  }
  return { ok: false, error: "invalid_decision" };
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
