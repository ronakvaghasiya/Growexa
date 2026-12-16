import assert from "node:assert/strict";
import test from "node:test";
import { calculateCollabRate, formatInrMinor } from "./rate-calculator";
import { renderInvoicePlainText, validateCreatorInvoiceDraft } from "./invoice";
import { defaultCollabContractBody, validateContractDraft } from "./contracts";

test("rate calculator returns transparent heuristic band", () => {
  const bad = calculateCollabRate({
    platform: "instagram",
    contentType: "reel",
    followersSelfReported: -1,
    engagementRateBps: 200,
  });
  assert.equal(bad.ok, false);

  const ok = calculateCollabRate({
    platform: "instagram",
    contentType: "reel",
    followersSelfReported: 25_000,
    engagementRateBps: 300,
  });
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.ok(ok.suggestedRateMinor >= 500_00);
    assert.ok(ok.bandHighMinor >= ok.suggestedRateMinor);
    assert.match(ok.disclaimer, /self-reported/i);
    assert.match(formatInrMinor(ok.suggestedRateMinor), /^₹/);
  }
});

test("invoice draft validates line items and totals", () => {
  const bad = validateCreatorInvoiceDraft({
    invoiceNumber: "INV-1",
    clientName: "Acme",
    lineItems: [],
  });
  assert.equal(bad.ok, false);

  const ok = validateCreatorInvoiceDraft({
    invoiceNumber: "INV-2026-001",
    clientName: "Acme Brand",
    clientEmail: "ops@acme.example",
    lineItems: [{ description: "1x Instagram Reel", quantity: 1, unitMinor: 15000_00 }],
    taxRateBps: 1800,
  });
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.value.subtotalMinor, 15000_00);
    assert.equal(ok.value.taxMinor, Math.round((15000_00 * 1800) / 10000));
    assert.equal(ok.value.totalMinor, ok.value.subtotalMinor + ok.value.taxMinor);
    const text = renderInvoicePlainText(ok.value);
    assert.match(text, /INV-2026-001/);
    assert.match(text, /not a tax invoice/i);
  }
});

test("contract draft template validates and stays draft status", () => {
  const body = defaultCollabContractBody({
    creatorName: "Ada",
    brandName: "Acme",
    deliverables: "2 reels",
    feeInr: "15000",
  });
  const ok = validateContractDraft({
    title: "Acme collab",
    counterpartyName: "Acme",
    bodyMarkdown: body,
    feeMinor: 15000_00,
  });
  assert.equal(ok.ok, true);
  if (ok.ok) assert.equal(ok.value.status, "draft");
});
