export type ConsentPurpose =
  | "marketing_email"
  | "product_updates"
  | "whatsapp_messaging"
  | "analytics"
  | "third_party_share";

export type PrivacyPreference = {
  organizationId: string;
  subjectId: string;
  purpose: ConsentPurpose;
  granted: boolean;
  /** Policy / notice version at decision time. */
  policyVersion: string;
  source: string;
  evidence: string | null;
  decidedAt: number;
  withdrawnAt: number | null;
};

export type PrivacyMutation =
  | { ok: true; preference: PrivacyPreference }
  | { ok: false; errorCode: string; error: string };

const PURPOSES = new Set<ConsentPurpose>([
  "marketing_email",
  "product_updates",
  "whatsapp_messaging",
  "analytics",
  "third_party_share",
]);

/**
 * Record versioned consent. Optional purposes must start unset (not prechecked).
 */
export function recordConsent(input: {
  organizationId: string;
  subjectId: string;
  purpose: ConsentPurpose;
  granted: boolean;
  policyVersion: string;
  source: string;
  evidence?: string | null;
  now?: number;
}): PrivacyMutation {
  if (!input.organizationId || !input.subjectId) {
    return { ok: false, errorCode: "invalid_scope", error: "organizationId and subjectId required" };
  }
  if (!PURPOSES.has(input.purpose)) {
    return { ok: false, errorCode: "invalid_purpose", error: "unknown purpose" };
  }
  const policyVersion = input.policyVersion.trim().slice(0, 40);
  if (!policyVersion) {
    return { ok: false, errorCode: "policy_version_required", error: "policyVersion required" };
  }
  const now = input.now ?? Date.now();
  return {
    ok: true,
    preference: {
      organizationId: input.organizationId,
      subjectId: input.subjectId.slice(0, 160),
      purpose: input.purpose,
      granted: input.granted,
      policyVersion,
      source: input.source.trim().slice(0, 80) || "user",
      evidence: input.evidence?.trim().slice(0, 500) ?? null,
      decidedAt: now,
      withdrawnAt: input.granted ? null : now,
    },
  };
}

export function withdrawConsent(
  existing: PrivacyPreference,
  opts?: { source?: string; evidence?: string | null; now?: number },
): PrivacyPreference {
  const now = opts?.now ?? Date.now();
  return {
    ...existing,
    granted: false,
    source: opts?.source?.trim().slice(0, 80) || existing.source,
    evidence: opts?.evidence?.trim().slice(0, 500) ?? existing.evidence,
    withdrawnAt: now,
    decidedAt: now,
  };
}

/** Messaging / outbound eligibility — withdrawal wins. */
export function isPurposeAllowed(
  preference: PrivacyPreference | null | undefined,
  purpose: ConsentPurpose,
  opts?: { requireExplicitGrant?: boolean },
): { allowed: boolean; errorCode?: string } {
  if (!preference || preference.purpose !== purpose) {
    if (opts?.requireExplicitGrant) {
      return { allowed: false, errorCode: "consent_required" };
    }
    return { allowed: false, errorCode: "consent_unknown" };
  }
  if (!preference.granted || preference.withdrawnAt) {
    return { allowed: false, errorCode: "consent_withdrawn" };
  }
  return { allowed: true };
}

/** UI contract: optional consents must not be prechecked. */
export function defaultOptionalConsentChecked(): false {
  return false;
}

/** Minimal evidence retained after withdrawal (drop free-text evidence). */
export function minimizeWithdrawnEvidence(preference: PrivacyPreference): PrivacyPreference {
  if (preference.granted) return preference;
  return {
    ...preference,
    evidence: preference.evidence ? "[withdrawn]" : null,
  };
}
