export type PasswordPolicyResult =
  | { ok: true }
  | { ok: false; reason: "too_short" | "too_long" | "missing_complexity" };

const MIN = 10;
const MAX = 128;

/** Enforce password policy client+server before calling Supabase. */
export function validatePassword(password: string): PasswordPolicyResult {
  if (password.length < MIN) return { ok: false, reason: "too_short" };
  if (password.length > MAX) return { ok: false, reason: "too_long" };
  const hasLetter = /[A-Za-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  if (!hasLetter || !hasNumber) return { ok: false, reason: "missing_complexity" };
  return { ok: true };
}

export const PASSWORD_POLICY_HINT =
  "Use at least 10 characters with at least one letter and one number.";
