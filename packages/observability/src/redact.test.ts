import assert from "node:assert/strict";
import test from "node:test";
import { redactString, redactValue } from "./redact";

test("redacts jwt and email in strings", () => {
  const jwt =
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.signature";
  assert.match(redactString(`token ${jwt}`), /\[REDACTED_JWT\]/);
  assert.match(redactString("mail user@example.com now"), /\[REDACTED_EMAIL\]/);
});

test("redacts secret-shaped object keys", () => {
  const out = redactValue({
    SUPABASE_SERVICE_ROLE_KEY: "sr_live_secret",
    webhook_secret: "whsec",
    organizationId: "org-1",
    nested: { access_token: "tok", count: 2 },
  }) as Record<string, unknown>;
  assert.equal(out.SUPABASE_SERVICE_ROLE_KEY, "[REDACTED]");
  assert.equal(out.webhook_secret, "[REDACTED]");
  assert.equal(out.organizationId, "org-1");
  assert.equal((out.nested as Record<string, unknown>).access_token, "[REDACTED]");
  assert.equal((out.nested as Record<string, unknown>).count, 2);
});
