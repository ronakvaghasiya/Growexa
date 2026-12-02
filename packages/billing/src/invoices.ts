import { z } from "zod";
import { money, taxOn } from "./money";
import type { CurrencyCode, InvoiceLine, InvoiceRecord, InvoiceStatus } from "./types";

export const invoiceDraftSchema = z.object({
  organizationId: z.string().uuid(),
  subscriptionId: z.string().uuid().nullable().optional(),
  currency: z.literal("INR").default("INR"),
  lines: z
    .array(
      z.object({
        description: z.string().min(1).max(240),
        quantity: z.number().int().positive().max(10_000),
        unitAmountMinor: z.number().int().nonnegative(),
      }),
    )
    .min(1)
    .max(50),
  taxRateBps: z.number().int().min(0).max(100_00).nullable().optional(),
  gstin: z.string().max(15).nullable().optional(),
  /** Sequence seed for invoice number — server authoritative */
  sequence: z.number().int().positive(),
  issuedAt: z.string().datetime().optional(),
});

export function buildInvoiceNumber(organizationId: string, sequence: number, issuedAt = new Date()): string {
  const y = issuedAt.getUTCFullYear();
  const m = String(issuedAt.getUTCMonth() + 1).padStart(2, "0");
  const org = organizationId.replace(/-/g, "").slice(0, 8).toUpperCase();
  const seq = String(sequence).padStart(6, "0");
  return `GX-${y}${m}-${org}-${seq}`;
}

export type InvoiceBuildResult =
  | { ok: true; invoice: Omit<InvoiceRecord, "id" | "paidAt"> & { paidAt: null } }
  | { ok: false; errorCode: string };

/**
 * Immutable invoice from verified transaction lines.
 * Tax fields optional until CA-approved GST config — null rate ⇒ taxMinor 0, no compliance claim.
 */
export function generateInvoice(raw: unknown): InvoiceBuildResult {
  const parsed = invoiceDraftSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, errorCode: "invalid_input" };

  const input = parsed.data;
  const lines: InvoiceLine[] = input.lines.map((l) => ({
    description: l.description,
    quantity: l.quantity,
    unitAmountMinor: l.unitAmountMinor,
    amountMinor: l.quantity * l.unitAmountMinor,
  }));

  const subtotalMinor = lines.reduce((sum, l) => sum + l.amountMinor, 0);
  if (!Number.isInteger(subtotalMinor) || subtotalMinor < 0) {
    return { ok: false, errorCode: "invalid_totals" };
  }

  const currency = input.currency as CurrencyCode;
  const taxRateBps = input.taxRateBps ?? null;
  const taxMinor =
    taxRateBps === null ? 0 : taxOn(money(subtotalMinor, currency), taxRateBps).amountMinor;
  const totalMinor = subtotalMinor + taxMinor;
  const issuedAt = input.issuedAt ?? new Date().toISOString();

  return {
    ok: true,
    invoice: {
      organizationId: input.organizationId,
      subscriptionId: input.subscriptionId ?? null,
      invoiceNumber: buildInvoiceNumber(input.organizationId, input.sequence, new Date(issuedAt)),
      status: "open" as InvoiceStatus,
      currency,
      subtotalMinor,
      taxMinor,
      totalMinor,
      taxRateBps,
      gstin: input.gstin ?? null,
      lines,
      issuedAt,
      paidAt: null,
    },
  };
}

/** Mark paid — only from verified payment path. */
export function markInvoicePaid(
  invoice: InvoiceRecord,
  paidAt: string,
): { ok: true; invoice: InvoiceRecord } | { ok: false; errorCode: string } {
  if (invoice.status === "paid") return { ok: true, invoice };
  if (invoice.status === "void" || invoice.status === "refunded") {
    return { ok: false, errorCode: "invoice_immutable_status" };
  }
  return {
    ok: true,
    invoice: { ...invoice, status: "paid", paidAt },
  };
}

export function canDownloadInvoice(input: {
  invoiceOrgId: string;
  requesterOrgId: string;
  isPlatformAdmin: boolean;
}): boolean {
  if (input.isPlatformAdmin) return true;
  return input.invoiceOrgId === input.requesterOrgId;
}

export type PaymentHistoryItem = {
  id: string;
  type: "invoice" | "payment" | "subscription_event";
  label: string;
  status: string;
  amountMinor: number | null;
  currency: CurrencyCode | null;
  occurredAt: string;
  downloadable: boolean;
};

export function paginateHistory<T>(items: T[], page: number, pageSize: number) {
  const safePage = Math.max(1, page);
  const safeSize = Math.min(100, Math.max(1, pageSize));
  const start = (safePage - 1) * safeSize;
  return {
    items: items.slice(start, start + safeSize),
    page: safePage,
    pageSize: safeSize,
    total: items.length,
    hasMore: start + safeSize < items.length,
  };
}
