import { z } from "zod";
import { money, taxOn } from "./money";
import type { Money } from "./types";

/**
 * GST configuration — subject to CA approval (B-GST-1).
 * Never assert compliance claims; rates stay configurable and gated.
 */

const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

export function validateGstin(gstin: string): { ok: true } | { ok: false; errorCode: string } {
  const v = gstin.trim().toUpperCase();
  if (!v) return { ok: false, errorCode: "gstin_required" };
  if (v.length !== 15) return { ok: false, errorCode: "gstin_length" };
  if (!GSTIN_REGEX.test(v)) return { ok: false, errorCode: "gstin_format" };
  return { ok: true };
}

export const billingProfileSchema = z.object({
  organizationId: z.string().uuid(),
  legalName: z.string().min(1).max(200),
  billingEmail: z.string().email().max(200),
  addressLine1: z.string().min(1).max(200),
  addressLine2: z.string().max(200).optional(),
  city: z.string().min(1).max(100),
  state: z.string().min(1).max(100),
  postalCode: z.string().min(4).max(12),
  country: z.literal("IN").default("IN"),
  gstin: z.string().max(15).nullable().optional(),
  /** CA-approved rate in basis points; null until approved */
  taxRateBps: z.number().int().min(0).max(100_00).nullable().optional(),
  caApproved: z.boolean().default(false),
});

export type BillingProfile = z.infer<typeof billingProfileSchema>;

export type TaxComputation = {
  taxable: Money;
  tax: Money;
  total: Money;
  taxRateBps: number | null;
  complianceClaim: false;
  message: string;
};

/**
 * Tax calculation for invoices. If CA not approved, tax is 0 and message discloses pending review.
 */
export function computeTax(input: {
  amountMinor: number;
  taxRateBps: number | null | undefined;
  caApproved: boolean;
}): TaxComputation {
  const taxable = money(input.amountMinor, "INR");
  if (!input.caApproved || input.taxRateBps == null) {
    return {
      taxable,
      tax: money(0, "INR"),
      total: taxable,
      taxRateBps: null,
      complianceClaim: false,
      message: "GST rate pending CA approval (B-GST-1). No tax asserted on this document.",
    };
  }
  const tax = taxOn(taxable, input.taxRateBps);
  return {
    taxable,
    tax,
    total: money(taxable.amountMinor + tax.amountMinor, "INR"),
    taxRateBps: input.taxRateBps,
    complianceClaim: false,
    message: "Tax computed from configured rate — not a legal compliance attestation.",
  };
}

export function saveBillingProfile(raw: unknown):
  | { ok: true; profile: BillingProfile }
  | { ok: false; errorCode: string } {
  const parsed = billingProfileSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, errorCode: "invalid_input" };

  const profile = parsed.data;
  if (profile.gstin) {
    const g = validateGstin(profile.gstin);
    if (!g.ok) return { ok: false, errorCode: g.errorCode };
    profile.gstin = profile.gstin.trim().toUpperCase();
  }

  if (profile.taxRateBps != null && !profile.caApproved) {
    return { ok: false, errorCode: "tax_rate_requires_ca_approval" };
  }

  return { ok: true, profile };
}
