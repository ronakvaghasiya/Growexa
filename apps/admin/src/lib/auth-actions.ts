"use server";

import { redirect } from "next/navigation";
import { safeRedirectPath } from "@growexa/auth";
import { adminSupabaseReady, createAdminSupabase } from "./supabase";

function redirectUnconfigured(path = "/login"): never {
  redirect(`${path}?error=supabase_unconfigured`);
}

export async function adminLoginAction(formData: FormData) {
  if (!adminSupabaseReady()) redirectUnconfigured();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const next = safeRedirectPath(String(formData.get("next") ?? "/privileged"), "/privileged");

  const supabase = await createAdminSupabase();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) redirect("/login?error=invalid_credentials");
  redirect(next);
}

export async function adminLogoutAction() {
  if (adminSupabaseReady()) {
    const supabase = await createAdminSupabase();
    await supabase.auth.signOut();
  }
  redirect("/login");
}

export async function enrollMfaAction() {
  if (!adminSupabaseReady()) redirectUnconfigured("/mfa");
  const supabase = await createAdminSupabase();
  const { error } = await supabase.auth.mfa.enroll({
    factorType: "totp",
    friendlyName: "Growexa Admin",
  });
  if (error) {
    redirect(`/mfa?error=${encodeURIComponent(error.message)}`);
  }
  redirect("/mfa?enrolled=1");
}

export async function verifyMfaAction(formData: FormData) {
  if (!adminSupabaseReady()) redirectUnconfigured("/mfa");
  const factorId = String(formData.get("factor_id") ?? "");
  const code = String(formData.get("code") ?? "").trim();
  const next = safeRedirectPath(String(formData.get("next") ?? "/privileged"), "/privileged");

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
