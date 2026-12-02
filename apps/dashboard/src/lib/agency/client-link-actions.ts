"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { can } from "@growexa/auth";
import { buildPrincipal } from "../nav";
import { createDashboardSupabase, dashboardSupabaseReady } from "../supabase";
import { requireDashboardWorkspace } from "../workspace";
import { assertClientsAllowed, evaluateAgencyGates } from "./gates";
import { isFeatureEnabled } from "../feature-flags";
import { authorizeClientLinkMutation, validateClientCreate } from "./clients";
import { mapRpcError } from "./client-link-errors";

const CLIENTS_PATH = "/app/clients";

function deny(code: string): never {
  redirect(`${CLIENTS_PATH}?error=${encodeURIComponent(code)}`);
}

function succeed(flag: "created" | "revoked"): never {
  redirect(`${CLIENTS_PATH}?${flag}=1`);
}

async function requireAgencyClientWrite() {
  if (!dashboardSupabaseReady()) deny("supabase_unconfigured");

  const gates = evaluateAgencyGates({
    agencyClientsLive: isFeatureEnabled("agencyClientsLive"),
    supabaseReady: true,
  });
  try {
    assertClientsAllowed(gates);
  } catch (e) {
    deny(e instanceof Error ? e.message : "agency_clients_gated");
  }

  const workspace = await requireDashboardWorkspace(CLIENTS_PATH);
  const principal = buildPrincipal({
    orgRole: workspace.active.role,
    selfServeRole: workspace.active.organization.orgType,
    emailVerified: workspace.emailVerified,
  });

  const authz = authorizeClientLinkMutation({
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

/** Provision a new client workspace shell + explicit agency link, or link an existing org UUID. */
export async function createClientLinkAction(formData: FormData) {
  const { workspace, supabase } = await requireAgencyClientWrite();
  const agencyOrganizationId = workspace.active.organizationId;

  const displayName = String(formData.get("display_name") ?? "").trim();
  const clientRaw = String(formData.get("client_organization_id") ?? "").trim();
  const clientOrganizationId = clientRaw || null;

  if (clientOrganizationId) {
    const valid = validateClientCreate({
      agencyOrganizationId,
      clientOrganizationId,
      displayName,
    });
    if (!valid.ok) deny(valid.error);
  } else if (!displayName || displayName.length > 160) {
    deny("invalid_display_name");
  }

  const { data, error } = await supabase.rpc("agency_create_client_link", {
    p_agency_organization_id: agencyOrganizationId,
    p_display_name: displayName,
    p_client_organization_id: clientOrganizationId,
  });

  if (error) {
    deny(mapRpcError(error.message));
  }
  if (!data) deny("create_failed");

  revalidatePath(CLIENTS_PATH);
  revalidatePath("/app/agency/dashboard");
  succeed("created");
}

/** Immediate revoke — revoked links never authorize. */
export async function revokeClientLinkAction(formData: FormData) {
  const { supabase } = await requireAgencyClientWrite();
  const linkId = String(formData.get("link_id") ?? "").trim();
  if (!linkId) deny("invalid_input");

  const { error } = await supabase.rpc("agency_revoke_client_link", {
    p_link_id: linkId,
  });

  if (error) {
    deny(mapRpcError(error.message));
  }

  revalidatePath(CLIENTS_PATH);
  revalidatePath("/app/agency/dashboard");
  succeed("revoked");
}
