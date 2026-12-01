/**
 * Versioned privacy / communication preferences (SCRUM-268).
 * WA messaging consent remains in `wa_consent`; this covers cross-channel purposes.
 */
export {
  defaultOptionalConsentChecked,
  isPurposeAllowed,
  minimizeWithdrawnEvidence,
  recordConsent,
  withdrawConsent,
  type ConsentPurpose,
  type PrivacyMutation,
  type PrivacyPreference,
} from "@growexa/security/privacy";

/** Current public privacy notice version shown on website forms. */
export const CURRENT_PRIVACY_POLICY_VERSION = "privacy-draft-2026-12-01";
