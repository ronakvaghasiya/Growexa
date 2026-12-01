export type AssuranceLevel = "aal1" | "aal2" | string | null | undefined;

/** Admin privileged routes require MFA AAL2. Recovery flows must re-establish AAL2. */
export function hasAdminMfaAssurance(aal: AssuranceLevel): boolean {
  return aal === "aal2";
}

export function adminMfaRequiredMessage(): string {
  return "Admin access requires multi-factor authentication (AAL2). Recovery codes do not bypass MFA.";
}
