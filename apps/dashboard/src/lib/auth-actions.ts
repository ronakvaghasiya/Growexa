"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  assertSelfServeRole,
  safeRedirectPath,
  validatePassword,
  type SelfServeRole,
} from "@growexa/auth";
import { createDashboardSupabase, dashboardSupabaseReady } from "./supabase";

const RESEND_COOLDOWN_MS = 60_000;
const resendBucket = new Map<string, number>();

function redirectUnconfigured(path: string): never {
  redirect(`${path}?error=supabase_unconfigured`);
}

export async function registerAction(formData: FormData) {
  if (!dashboardSupabaseReady()) redirectUnconfigured("/register");

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const displayName = String(formData.get("display_name") ?? "").trim();

  if (!email || !email.includes("@")) {
    redirect("/register?error=invalid_email");
  }
  const policy = validatePassword(password);
  if (!policy.ok) {
    redirect("/register?error=password_policy");
  }

  const supabase = await createDashboardSupabase();
  const origin = (await headers()).get("origin") ?? "http://localhost:3001";
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { display_name: displayName || undefined },
      emailRedirectTo: `${origin}/auth/callback?next=/onboarding`,
    },
  });

  if (error) {
    redirect("/register?error=signup_failed");
  }

  if (data.user && !data.session) {
    redirect("/verify-email");
  }
  redirect("/onboarding");
}

export async function loginAction(formData: FormData) {
  if (!dashboardSupabaseReady()) redirectUnconfigured("/login");

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const next = safeRedirectPath(String(formData.get("next") ?? "/app"));

  const supabase = await createDashboardSupabase();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    redirect(`/login?error=invalid_credentials&next=${encodeURIComponent(next)}`);
  }

  // Role-home for creator/brand when landing on generic /app
  if (next === "/app" || next === "/app/") {
    const { tryLoadDashboardWorkspace } = await import("./workspace");
    const { defaultHomePath } = await import("./feature-flags");
    const workspace = await tryLoadDashboardWorkspace();
    if (workspace) {
      redirect(defaultHomePath(workspace.active.organization.orgType));
    }
  }
  redirect(next);
}

export async function logoutAction() {
  if (dashboardSupabaseReady()) {
    const supabase = await createDashboardSupabase();
    await supabase.auth.signOut();
  }
  redirect("/login");
}

export async function requestPasswordResetAction(formData: FormData) {
  if (!dashboardSupabaseReady()) redirectUnconfigured("/forgot-password");
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const origin = (await headers()).get("origin") ?? "http://localhost:3001";
  if (email) {
    const supabase = await createDashboardSupabase();
    await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${origin}/auth/callback?next=/reset-password`,
    });
  }
  // Always generic — prevent account enumeration
  redirect("/forgot-password?sent=1");
}

export async function updatePasswordAction(formData: FormData) {
  if (!dashboardSupabaseReady()) redirectUnconfigured("/reset-password");
  const password = String(formData.get("password") ?? "");
  const policy = validatePassword(password);
  if (!policy.ok) redirect("/reset-password?error=password_policy");

  const supabase = await createDashboardSupabase();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    redirect("/reset-password?error=expired");
  }
  redirect("/login?reset=1");
}

export async function resendVerificationAction() {
  if (!dashboardSupabaseReady()) redirectUnconfigured("/verify-email");
  const supabase = await createDashboardSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) {
    redirect("/verify-email?error=signin_required");
  }

  const now = Date.now();
  const last = resendBucket.get(user.id) ?? 0;
  if (now - last < RESEND_COOLDOWN_MS) {
    redirect("/verify-email?error=rate_limited");
  }
  resendBucket.set(user.id, now);

  const origin = (await headers()).get("origin") ?? "http://localhost:3001";
  const { error } = await supabase.auth.resend({
    type: "signup",
    email: user.email,
    options: { emailRedirectTo: `${origin}/auth/callback?next=/onboarding` },
  });
  if (error) redirect("/verify-email?error=resend_failed");
  redirect("/verify-email?sent=1");
}

export async function startGoogleOAuthAction(formData: FormData) {
  if (!dashboardSupabaseReady()) redirectUnconfigured("/login");
  const next = safeRedirectPath(String(formData.get("next") ?? "/app"));
  const errorReturn = safeRedirectPath(String(formData.get("error_return") ?? "/login"));
  const origin = (await headers()).get("origin") ?? "http://localhost:3001";
  const supabase = await createDashboardSupabase();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });
  if (error || !data.url) {
    redirect(`${errorReturn}?error=google_oauth_pending`);
  }
  redirect(data.url);
}

export async function completeOnboardingAction(formData: FormData) {
  if (!dashboardSupabaseReady()) redirectUnconfigured("/onboarding");

  let role: SelfServeRole;
  try {
    role = assertSelfServeRole(String(formData.get("role") ?? ""));
  } catch {
    redirect("/onboarding?error=invalid_role");
  }

  const organizationName = String(formData.get("organization_name") ?? "").trim();
  const displayName = String(formData.get("display_name") ?? "").trim();
  if (!organizationName) redirect("/onboarding?error=org_required");

  const supabase = await createDashboardSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: orgId, error } = await supabase.rpc("complete_role_onboarding", {
    p_role: role,
    p_organization_name: organizationName,
    p_display_name: displayName || null,
  });
  if (error) {
    redirect("/onboarding?error=onboarding_failed");
  }

  // Funnel hooks — org now exists; never block redirect on analytics failure.
  if (typeof orgId === "string" && orgId.length > 0) {
    const { recordProductAnalyticsEvent } = await import("./analytics/record-event");
    await recordProductAnalyticsEvent({
      organizationId: orgId,
      name: "auth.signup",
      actorUserId: user?.id ?? null,
      properties: { role, channel: "email_password" },
    });
    await recordProductAnalyticsEvent({
      organizationId: orgId,
      name: "onboarding.completed",
      actorUserId: user?.id ?? null,
      properties: { role },
    });
  }

  const { defaultHomePath } = await import("./feature-flags");
  redirect(defaultHomePath(role));
}
