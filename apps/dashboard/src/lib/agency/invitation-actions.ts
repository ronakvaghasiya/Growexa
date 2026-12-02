"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { can } from "@growexa/auth";
import { buildPrincipal } from "../nav";
import { createDashboardSupabase, dashboardSupabaseReady } from "../supabase";
import { requireDashboardWorkspace } from "../workspace";
import { assertTeamAllowed, evaluateAgencyGates } from "./gates";
import { isFeatureEnabled } from "../feature-flags";
import {
  assertCanInviteRole,
  authorizeTeamInviteMutation,
  createInvitationToken,
  defaultInvitationExpiry,
  validateInvitationCreate,
} from "./invitations";
import { mapInviteRpcError } from "./invitation-errors";
import type { AgencyTeamRole } from "./types";

const TEAM_PATH = "/app/agency/team";

function deny(code: string): never {
  redirect(`${TEAM_PATH}?error=${encodeURIComponent(code)}`);
}

function succeed(flag: "created" | "revoked"): never {
  redirect(`${TEAM_PATH}?${flag}=1`);
}

async function requireAgencyTeamWrite() {
  if (!dashboardSupabaseReady()) deny("supabase_unconfigured");

  const gates = evaluateAgencyGates({
    agencyClientsLive: isFeatureEnabled("agencyClientsLive"),
    supabaseReady: true,
  });
  try {
    assertTeamAllowed(gates);
  } catch (e) {
    deny(e instanceof Error ? e.message : "agency_team_gated");
  }

  const workspace = await requireDashboardWorkspace(TEAM_PATH);
  const principal = buildPrincipal({
    orgRole: workspace.active.role,
    selfServeRole: workspace.active.organization.orgType,
    emailVerified: workspace.emailVerified,
  });

  const authz = authorizeTeamInviteMutation({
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

/** Persist a pending team invitation. Email delivery stays pending until SMTP is configured. */
export async function createTeamInvitationAction(formData: FormData) {
  const { workspace, supabase } = await requireAgencyTeamWrite();
  const agencyOrganizationId = workspace.active.organizationId;

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const teamRole = String(formData.get("team_role") ?? "staff").trim() as AgencyTeamRole;
  const now = new Date();
  const expiresAt = defaultInvitationExpiry(now, 7);

  const valid = validateInvitationCreate({
    email,
    teamRole,
    expiresAt,
    now: now.toISOString(),
  });
  if (!valid.ok) deny(valid.error);

  const grant = assertCanInviteRole({
    orgRole: workspace.active.role,
    teamRole,
  });
  if (!grant.ok) deny(grant.error);

  const { tokenHash } = createInvitationToken();

  const { data, error } = await supabase.rpc("agency_create_team_invitation", {
    p_agency_organization_id: agencyOrganizationId,
    p_email: email,
    p_team_role: teamRole,
    p_token_hash: tokenHash,
    p_expires_at: expiresAt,
  });

  if (error) {
    deny(mapInviteRpcError(error.message));
  }
  if (!data) deny("create_failed");

  revalidatePath(TEAM_PATH);
  succeed("created");
}

/** Revoke a pending invitation — seat quota released; invite unusable. */
export async function revokeTeamInvitationAction(formData: FormData) {
  const { supabase } = await requireAgencyTeamWrite();
  const invitationId = String(formData.get("invitation_id") ?? "").trim();
  if (!invitationId) deny("invalid_input");

  const { error } = await supabase.rpc("agency_revoke_team_invitation", {
    p_invitation_id: invitationId,
  });

  if (error) {
    deny(mapInviteRpcError(error.message));
  }

  revalidatePath(TEAM_PATH);
  succeed("revoked");
}
