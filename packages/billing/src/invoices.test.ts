import assert from "node:assert/strict";
import test from "node:test";
import {
  canDownloadInvoice,
  generateInvoice,
  markInvoicePaid,
  paginateHistory,
} from "./invoices";

const orgId = "11111111-1111-4111-8111-111111111111";
const otherOrg = "22222222-2222-4222-8222-222222222222";

test("generate invoice with unique number and minor totals", () => {
  const r = generateInvoice({
    organizationId: orgId,
    subscriptionId: null,
    lines: [{ description: "Starter monthly", quantity: 1, unitAmountMinor: 99_900 }],
    taxRateBps: null,
    sequence: 1,
    issuedAt: "2026-03-02T00:00:00.000Z",
  });
  assert.equal(r.ok, true);
  if (r.ok) {
    assert.match(r.invoice.invoiceNumber, /^GX-202603-/);
    assert.equal(r.invoice.subtotalMinor, 99_900);
    assert.equal(r.invoice.taxMinor, 0);
    assert.equal(r.invoice.totalMinor, 99_900);
  }
});

test("tax fields when rate provided", () => {
  const r = generateInvoice({
    organizationId: orgId,
    lines: [{ description: "Growth", quantity: 1, unitAmountMinor: 100_000 }],
    taxRateBps: 1800,
    sequence: 2,
  });
  assert.equal(r.ok, true);
  if (r.ok) {
    assert.equal(r.invoice.taxMinor, 18_000);
    assert.equal(r.invoice.totalMinor, 118_000);
  }
});

test("authorized downloads only", () => {
  assert.equal(
    canDownloadInvoice({ invoiceOrgId: orgId, requesterOrgId: orgId, isPlatformAdmin: false }),
    true,
  );
  assert.equal(
    canDownloadInvoice({ invoiceOrgId: orgId, requesterOrgId: otherOrg, isPlatformAdmin: false }),
    false,
  );
  assert.equal(
    canDownloadInvoice({ invoiceOrgId: orgId, requesterOrgId: otherOrg, isPlatformAdmin: true }),
    true,
  );
});

test("mark paid immutable against void", () => {
  const built = generateInvoice({
    organizationId: orgId,
    lines: [{ description: "x", quantity: 1, unitAmountMinor: 100 }],
    sequence: 3,
  });
  assert.equal(built.ok, true);
  if (!built.ok) return;
  const invoice = { ...built.invoice, id: "inv_1", status: "void" as const, paidAt: null };
  const r = markInvoicePaid(invoice, "2026-03-02T00:00:00.000Z");
  assert.equal(r.ok, false);
});

test("paginate payment history", () => {
  const items = Array.from({ length: 5 }, (_, i) => i);
  const page = paginateHistory(items, 2, 2);
  assert.deepEqual(page.items, [2, 3]);
  assert.equal(page.hasMore, true);
});
