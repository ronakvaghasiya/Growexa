import assert from "node:assert/strict";
import test from "node:test";
import { computeTax, saveBillingProfile, validateGstin } from "./gst";

test("GSTIN validation", () => {
  assert.equal(validateGstin("27AAPFU0939F1ZV").ok, true);
  assert.equal(validateGstin("bad").ok, false);
  assert.equal(validateGstin("27AAPFU0939F1Z").ok, false);
});

test("tax calculation without CA approval asserts nothing", () => {
  const t = computeTax({ amountMinor: 100_000, taxRateBps: 1800, caApproved: false });
  assert.equal(t.tax.amountMinor, 0);
  assert.equal(t.complianceClaim, false);
  assert.match(t.message, /B-GST-1/);
});

test("tax calculation with CA approval uses rate", () => {
  const t = computeTax({ amountMinor: 100_000, taxRateBps: 1800, caApproved: true });
  assert.equal(t.tax.amountMinor, 18_000);
  assert.equal(t.total.amountMinor, 118_000);
  assert.equal(t.complianceClaim, false);
});

test("billing profile rejects tax rate without CA approval", () => {
  const r = saveBillingProfile({
    organizationId: "11111111-1111-4111-8111-111111111111",
    legalName: "Acme",
    billingEmail: "billing@example.com",
    addressLine1: "1 Main",
    city: "Mumbai",
    state: "MH",
    postalCode: "400001",
    country: "IN",
    gstin: "27AAPFU0939F1ZV",
    taxRateBps: 1800,
    caApproved: false,
  });
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(r.errorCode, "tax_rate_requires_ca_approval");
});
