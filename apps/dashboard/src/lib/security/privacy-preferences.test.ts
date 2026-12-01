import assert from "node:assert/strict";
import test from "node:test";
import {
  CURRENT_PRIVACY_POLICY_VERSION,
  defaultOptionalConsentChecked,
  isPurposeAllowed,
  recordConsent,
  withdrawConsent,
} from "./privacy-preferences";

test("privacy prefs: withdrawal blocks messaging purpose; no prechecked optional", () => {
  assert.equal(defaultOptionalConsentChecked(), false);
  assert.ok(CURRENT_PRIVACY_POLICY_VERSION.length > 0);

  const saved = recordConsent({
    organizationId: "org",
    subjectId: "user@example.com",
    purpose: "product_updates",
    granted: true,
    policyVersion: CURRENT_PRIVACY_POLICY_VERSION,
    source: "settings",
  });
  assert.equal(saved.ok, true);
  if (!saved.ok) return;

  assert.equal(isPurposeAllowed(saved.preference, "product_updates").allowed, true);
  const out = withdrawConsent(saved.preference);
  assert.equal(isPurposeAllowed(out, "product_updates").allowed, false);
});
