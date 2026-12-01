import assert from "node:assert/strict";
import test from "node:test";
import {
  defaultOptionalConsentChecked,
  isPurposeAllowed,
  minimizeWithdrawnEvidence,
  recordConsent,
  withdrawConsent,
} from "./privacy";

test("versioned consent; withdrawal enforced; no prechecked optional", () => {
  assert.equal(defaultOptionalConsentChecked(), false);
  const granted = recordConsent({
    organizationId: "org",
    subjectId: "lead-1",
    purpose: "marketing_email",
    granted: true,
    policyVersion: "privacy-2026-12-01",
    source: "contact_form",
    evidence: "checkbox",
  });
  assert.equal(granted.ok, true);
  if (!granted.ok) return;
  assert.equal(isPurposeAllowed(granted.preference, "marketing_email").allowed, true);

  const withdrawn = withdrawConsent(granted.preference, { source: "user_settings" });
  assert.equal(isPurposeAllowed(withdrawn, "marketing_email").allowed, false);
  assert.equal(isPurposeAllowed(withdrawn, "marketing_email").errorCode, "consent_withdrawn");
  const minimized = minimizeWithdrawnEvidence(withdrawn);
  assert.equal(minimized.evidence, "[withdrawn]");

  assert.equal(
    isPurposeAllowed(null, "whatsapp_messaging", { requireExplicitGrant: true }).allowed,
    false,
  );
});
