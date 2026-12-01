export type AuthGateUser = {
  id: string;
  email_confirmed_at?: string | null;
};

export type AuthGateInput = {
  configured: boolean;
  user: AuthGateUser | null;
  requireEmailVerified?: boolean;
  requireOnboarding?: boolean;
  onboardingComplete?: boolean;
  loginPath?: string;
  verifyEmailPath?: string;
  onboardingPath?: string;
  requestPath?: string;
};

export type AuthGateResult =
  | { ok: true }
  | {
      ok: false;
      path: string;
      error?: string;
      next?: string;
    };

/**
 * Pure dashboard auth gate used by middleware (SCRUM-65/67/69).
 * Fail closed when Supabase is unconfigured; never invent sessions.
 */
export function resolveAuthGate(input: AuthGateInput): AuthGateResult {
  const loginPath = input.loginPath ?? "/login";
  const verifyEmailPath = input.verifyEmailPath ?? "/verify-email";
  const onboardingPath = input.onboardingPath ?? "/onboarding";

  if (!input.configured) {
    return {
      ok: false,
      path: loginPath,
      error: "supabase_unconfigured",
      next: input.requestPath,
    };
  }

  if (!input.user) {
    return {
      ok: false,
      path: loginPath,
      next: input.requestPath,
    };
  }

  if (input.requireEmailVerified !== false && !input.user.email_confirmed_at) {
    return { ok: false, path: verifyEmailPath };
  }

  if (input.requireOnboarding && !input.onboardingComplete) {
    return { ok: false, path: onboardingPath };
  }

  return { ok: true };
}
