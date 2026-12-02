"use server";

import { redirect } from "next/navigation";
import { safeRedirectPath } from "@growexa/auth";
import { sanitizeMfaErrorMessage, toClientEnrollState, type MfaEnrollState } from "./mfa-enroll";
import { adminSupabaseReady, createAdminSupabase } from "./supabase";

function redirectUnconfigured(path = "/login"): never {
  redirect(`${path}?error=supabase_unconfigured`);
}

export async function adminLoginAction(formData: FormData) {
  if (!adminSupabaseReady()) redirectUnconfigured();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const next = safeRedirectPath(String(formData.get("next") ?? "/admin"), "/admin");

  const supabase = await createAdminSupabase();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) redirect("/login?error=invalid_credentials");

  // AAL1 after password: send operators straight to MFA instead of bouncing on /admin.
  const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  const current = aalData?.currentLevel ?? null;
  if (current !== "aal2") {
    redirect(`/mfa?next=${encodeURIComponent(next)}`);
  }

  redirect(next);
}

export async function adminLogoutAction() {
  if (adminSupabaseReady()) {
    const supabase = await createAdminSupabase();
    await supabase.auth.signOut();
  }
  redirect("/login");
}

/**
 * Start TOTP enrollment and return QR + secret once to the client action state.
 * Never redirect with secrets; never log enroll payloads.
 */
export async function enrollMfaAction(
  prev: MfaEnrollState,
  formData: FormData,
): Promise<MfaEnrollState> {
  void prev;
  void formData;
  if (!adminSupabaseReady()) {
    return { kind: "error", message: "Supabase is not configured for this admin app." };
  }

  const supabase = await createAdminSupabase();
  const { data, error } = await supabase.auth.mfa.enroll({
    factorType: "totp",
    friendlyName: "Growexa Admin",
  });

  if (error || !data) {
    return {
      kind: "error",
      message: sanitizeMfaErrorMessage(error?.message),
    };
  }

  // Intentionally no console.log / redirect of totp fields.
  return toClientEnrollState(data);
}

/** Remove an unverified factor so the operator can re-enroll and see QR/secret again. */
export async function cancelIncompleteMfaAction(formData: FormData) {
  if (!adminSupabaseReady()) redirectUnconfigured("/mfa");
  const factorId = String(formData.get("factor_id") ?? "").trim();
  if (!factorId) redirect("/mfa?error=missing_factor");

  const supabase = await createAdminSupabase();
  const { error } = await supabase.auth.mfa.unenroll({ factorId });
  if (error) {
    redirect(`/mfa?error=${encodeURIComponent(sanitizeMfaErrorMessage(error.message))}`);
  }
  redirect("/mfa");
}

export async function verifyMfaAction(formData: FormData) {
  if (!adminSupabaseReady()) redirectUnconfigured("/mfa");
  const factorId = String(formData.get("factor_id") ?? "");
  const code = String(formData.get("code") ?? "").trim();
  const next = safeRedirectPath(String(formData.get("next") ?? "/admin"), "/admin");

  const supabase = await createAdminSupabase();
  const { data: challenge, error: challengeError } = await supabase.auth.mfa.challenge({
    factorId,
  });
  if (challengeError) redirect("/mfa?error=challenge_failed");

  const { error } = await supabase.auth.mfa.verify({
    factorId,
    challengeId: challenge.id,
    code,
  });
  if (error) redirect("/mfa?error=invalid_code");
  redirect(next);
}
