"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { can } from "@growexa/auth";
import { buildPrincipal } from "../nav";
import { createDashboardSupabase, dashboardSupabaseReady } from "../supabase";
import { requireDashboardWorkspace } from "../workspace";
import { assertApprovalsAllowed, evaluateAgencyGates } from "./gates";
import { isFeatureEnabled } from "../feature-flags";
import {
  authorizeApprovalCreate,
  validateApprovalDecision,
  validateApprovalRequest,
} from "./approvals";
import { mapApprovalRpcError } from "./approval-errors";

const APPROVALS_PATH = "/app/agency/approvals";

function deny(code: string): never {
  redirect(`${APPROVALS_PATH}?error=${encodeURIComponent(code)}`);
}

function succeed(flag: "created" | "decided"): never {
  redirect(`${APPROVALS_PATH}?${flag}=1`);
}

async function requireAgencyApprovalWrite() {
  if (!dashboardSupabaseReady()) deny("supabase_unconfigured");

  const gates = evaluateAgencyGates({
    agencyClientsLive: isFeatureEnabled("agencyClientsLive"),
    supabaseReady: true,
  });
  try {
    assertApprovalsAllowed(gates);
  } catch (e) {
    deny(e instanceof Error ? e.message : "agency_approvals_gated");
  }

  const workspace = await requireDashboardWorkspace(APPROVALS_PATH);
  const principal = buildPrincipal({
    orgRole: workspace.active.role,
    selfServeRole: workspace.active.organization.orgType,
    emailVerified: workspace.emailVerified,
  });

  const authz = authorizeApprovalCreate({
    orgType: workspace.active.organization.orgType,
    orgRole: workspace.active.role,
    canManageOrg: can(principal, "org:manage"),
  });
  if (!authz.ok) deny(authz.error);

  return {
    workspace,
    supabase: await createDashboardSupabase(),
  };
}

/** Create a pending client approval request against an active linked client. */
export async function createApprovalRequestAction(formData: FormData) {
  const { workspace, supabase } = await requireAgencyApprovalWrite();
  const agencyOrganizationId = workspace.active.organizationId;

  const title = String(formData.get("title") ?? "").trim();
  const assetRefRaw = String(formData.get("asset_ref") ?? "").trim();
  const clientOrganizationId = String(formData.get("client_organization_id") ?? "").trim();

  const valid = validateApprovalRequest({
    title,
    assetRef: assetRefRaw || null,
    clientOrganizationId,
  });
  if (!valid.ok) deny(valid.error);
  if (!clientOrganizationId) deny("invalid_input");

  const { data, error } = await supabase.rpc("agency_create_approval_request", {
    p_agency_organization_id: agencyOrganizationId,
    p_client_organization_id: clientOrganizationId,
    p_title: title,
    p_asset_ref: assetRefRaw || null,
    p_reviewer_user_id: null,
  });

  if (error) {
    deny(mapApprovalRpcError(error.message));
  }
  if (!data) deny("create_failed");

  revalidatePath(APPROVALS_PATH);
  revalidatePath("/app/agency/dashboard");
  succeed("created");
}

/** Record an approved / rejected / canceled decision on a pending request. */
export async function decideApprovalAction(formData: FormData) {
  const { supabase } = await requireAgencyApprovalWrite();
  const requestId = String(formData.get("request_id") ?? "").trim();
  const decisionRaw = String(formData.get("decision") ?? "").trim();
  const noteRaw = String(formData.get("note") ?? "").trim();

  if (!requestId) deny("invalid_input");

  const parsed = validateApprovalDecision(decisionRaw);
  if (!parsed.ok) deny(parsed.error);

  const { error } = await supabase.rpc("agency_decide_approval", {
    p_request_id: requestId,
    p_decision: parsed.decision,
    p_note: noteRaw || null,
  });

  if (error) {
    deny(mapApprovalRpcError(error.message));
  }

  revalidatePath(APPROVALS_PATH);
  revalidatePath("/app/agency/dashboard");
  succeed("decided");
}
