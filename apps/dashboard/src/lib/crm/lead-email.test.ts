import assert from "node:assert/strict";
import test from "node:test";
import { canSendFollowUpEmail, sendFollowUpEmail } from "./lead-email";

test("consent and suppression gate email", () => {
  const noConsent = canSendFollowUpEmail({
    toEmail: "a@b.co",
    templateKey: "reminder",
    consentAt: null,
    emailSuppressed: false,
  });
  assert.ok(noConsent && !noConsent.ok && noConsent.errorCode === "no_consent");
  const suppressed = canSendFollowUpEmail({
    toEmail: "a@b.co",
    templateKey: "reminder",
    consentAt: new Date().toISOString(),
    emailSuppressed: true,
  });
  assert.ok(suppressed && !suppressed.ok && suppressed.errorCode === "suppressed");
});

test("email gated without provider key", async () => {
  const result = await sendFollowUpEmail(
    {
      toEmail: "a@b.co",
      templateKey: "intro",
      consentAt: new Date().toISOString(),
      emailSuppressed: false,
    },
    { env: {} },
  );
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.status, "gated");
});
