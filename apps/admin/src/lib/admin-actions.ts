"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { canAdmin } from "@growexa/auth";
import { requireAdminSession } from "./session";
import { createAdminSupabase } from "./supabase";

function fail(path: string, code: string): never {
  redirect(`${path}?error=${encodeURIComponent(code)}`);
}

/** Sensitive mutations require re-typed confirmation fields + email reauth. */
export async function createOrganizationAction(formData: FormData) {
  const session = await requireAdminSession("admin:orgs:write");
  if (!canAdmin(session.adminRole, "admin:orgs:write", session.mfaAal)) {
    fail("/admin/orgs", "forbidden");
  }

  const name = String(formData.get("name") ?? "").trim();
  const slug = String(formData.get("slug") ?? "")
    .trim()
    .toLowerCase();
  const orgType = String(formData.get("org_type") ?? "agency");
  const inviteEmail = String(formData.get("invite_email") ?? "").trim() || null;
  const reauth = String(formData.get("reauth_email") ?? "").trim().toLowerCase();

  if (!name || !slug) fail("/admin/orgs", "invalid_input");
  if (!session.email || reauth !== session.email.toLowerCase()) {
    fail("/admin/orgs", "reauth_required");
  }

  const supabase = await createAdminSupabase();
  const { error } = await supabase.rpc("admin_create_organization", {
    p_name: name,
    p_slug: slug,
    p_org_type: orgType,
    p_invite_email: inviteEmail,
  });

  if (error) fail("/admin/orgs", error.message.includes("forbidden") ? "forbidden" : "create_failed");
  revalidatePath("/admin/orgs");
  revalidatePath("/admin");
  redirect("/admin/orgs?created=1");
}

export async function setOrganizationStatusAction(formData: FormData) {
  const session = await requireAdminSession("admin:orgs:write");
  const orgId = String(formData.get("organization_id") ?? "");
  const status = String(formData.get("status") ?? "");
  const confirmName = String(formData.get("confirm_name") ?? "");
  const reauth = String(formData.get("reauth_email") ?? "").trim().toLowerCase();

  if (!orgId || !["active", "paused", "disabled"].includes(status)) {
    fail(`/admin/orgs/${orgId}`, "invalid_input");
  }
  if (!session.email || reauth !== session.email.toLowerCase()) {
    fail(`/admin/orgs/${orgId}`, "reauth_required");
  }

  const supabase = await createAdminSupabase();
  const { error } = await supabase.rpc("admin_set_organization_status", {
    p_organization_id: orgId,
    p_status: status,
    p_confirm_name: confirmName,
  });

  if (error) {
    const code = error.message.includes("confirmation")
      ? "confirmation_mismatch"
      : error.message.includes("forbidden")
        ? "forbidden"
        : "update_failed";
    fail(`/admin/orgs/${orgId}`, code);
  }

  revalidatePath(`/admin/orgs/${orgId}`);
  revalidatePath("/admin/orgs");
  redirect(`/admin/orgs/${orgId}?updated=1`);
}

export async function setMembershipStatusAction(formData: FormData) {
  const session = await requireAdminSession("admin:users:write");
  const membershipId = String(formData.get("membership_id") ?? "");
  const userId = String(formData.get("user_id") ?? "");
  const status = String(formData.get("status") ?? "");
  const reason = String(formData.get("reason") ?? "").trim();
  const reauth = String(formData.get("reauth_email") ?? "").trim().toLowerCase();

  if (!membershipId || !["active", "invited", "revoked"].includes(status)) {
    fail(`/admin/users/${userId}`, "invalid_input");
  }
  if (reason.length < 3) fail(`/admin/users/${userId}`, "reason_required");
  if (!session.email || reauth !== session.email.toLowerCase()) {
    fail(`/admin/users/${userId}`, "reauth_required");
  }
  if (userId === session.userId && status === "revoked") {
    fail(`/admin/users/${userId}`, "self_action_denied");
  }

  const supabase = await createAdminSupabase();
  const { error } = await supabase.rpc("admin_set_membership_status", {
    p_membership_id: membershipId,
    p_status: status,
    p_reason: reason,
  });

  if (error) {
    fail(
      `/admin/users/${userId}`,
      error.message.includes("self_action") ? "self_action_denied" : "update_failed",
    );
  }

  revalidatePath(`/admin/users/${userId}`);
  redirect(`/admin/users/${userId}?updated=1`);
}

export async function setFeatureFlagAction(formData: FormData) {
  const session = await requireAdminSession("admin:settings:write");
  if (!canAdmin(session.adminRole, "admin:settings:write", session.mfaAal)) {
    fail("/admin/settings", "forbidden");
  }

  const key = String(formData.get("key") ?? "").trim();
  const enabled = String(formData.get("enabled") ?? "") === "true";
  const confirm = String(formData.get("confirm") ?? "") === "on";
  const reauth = String(formData.get("reauth_email") ?? "").trim().toLowerCase();

  if (!key) fail("/admin/settings", "invalid_input");
  if (!confirm) fail("/admin/settings", "confirmation_required");
  if (!session.email || reauth !== session.email.toLowerCase()) {
    fail("/admin/settings", "reauth_required");
  }

  const supabase = await createAdminSupabase();
  const { error } = await supabase.rpc("admin_set_feature_flag", {
    p_key: key,
    p_enabled: enabled,
    p_description: null,
    p_confirm: true,
  });

  if (error) fail("/admin/settings", "update_failed");
  revalidatePath("/admin/settings");
  redirect("/admin/settings?updated=1");
}
