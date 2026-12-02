import { isQuoteExpired } from "./budget";
import { isValidUuid } from "./registration";
import type { RegionalMediaBookingStatus } from "./types";

export type BookingDraftInput = {
  quoteId: string;
  pageId: string;
  ownerOrganizationId: string;
  organizationId: string;
  idempotencyKey: string;
  priceMinor: number;
  currency?: string;
};

export type BookingValidationResult =
  | {
      ok: true;
      value: {
        quoteId: string;
        pageId: string;
        ownerOrganizationId: string;
        organizationId: string;
        idempotencyKey: string;
        priceMinor: number;
        currency: "INR";
        status: "pending_owner";
        paymentAllowed: false;
      };
    }
  | { ok: false; error: string };

/**
 * Booking from quotes — idempotent; price snapshot; no payment before provider + owner accept.
 */
export function validateBookingDraft(
  input: BookingDraftInput & {
    quoteExpiresAt: string;
    quoteTotalMinor: number;
    now?: Date;
  },
): BookingValidationResult {
  if (!isValidUuid(input.quoteId)) return { ok: false, error: "invalid_quote" };
  if (!isValidUuid(input.pageId)) return { ok: false, error: "invalid_page" };
  if (!isValidUuid(input.ownerOrganizationId)) return { ok: false, error: "invalid_owner_org" };
  if (!isValidUuid(input.organizationId)) return { ok: false, error: "invalid_org" };

  if (
    typeof input.idempotencyKey !== "string" ||
    input.idempotencyKey.trim().length < 8 ||
    input.idempotencyKey.trim().length > 128
  ) {
    return { ok: false, error: "invalid_idempotency_key" };
  }

  if (isQuoteExpired(input.quoteExpiresAt, input.now)) {
    return { ok: false, error: "quote_expired" };
  }

  if (!Number.isInteger(input.priceMinor) || input.priceMinor <= 0) {
    return { ok: false, error: "invalid_price_snapshot" };
  }

  // Snapshot must match server quote line — not invent totals
  if (input.priceMinor > input.quoteTotalMinor) {
    return { ok: false, error: "price_exceeds_quote" };
  }

  const currency = (input.currency ?? "INR").toUpperCase();
  if (currency !== "INR") return { ok: false, error: "invalid_currency" };

  return {
    ok: true,
    value: {
      quoteId: input.quoteId,
      pageId: input.pageId,
      ownerOrganizationId: input.ownerOrganizationId,
      organizationId: input.organizationId,
      idempotencyKey: input.idempotencyKey.trim(),
      priceMinor: input.priceMinor,
      currency: "INR",
      status: "pending_owner",
      paymentAllowed: false,
    },
  };
}

export function isDuplicateBooking(
  existing: Array<{ organizationId: string; idempotencyKey: string }>,
  candidate: { organizationId: string; idempotencyKey: string },
): boolean {
  return existing.some(
    (e) =>
      e.organizationId === candidate.organizationId &&
      e.idempotencyKey === candidate.idempotencyKey,
  );
}

export function canOwnerAccept(input: {
  actorOrgId: string;
  ownerOrganizationId: string;
  status: RegionalMediaBookingStatus;
}): boolean {
  return (
    input.actorOrgId === input.ownerOrganizationId && input.status === "pending_owner"
  );
}

/** Payment stays false until provider live + owner accepted. */
export function paymentAllowedAfterAccept(input: {
  paymentsProviderLive: boolean;
  status: RegionalMediaBookingStatus;
}): boolean {
  return input.paymentsProviderLive && input.status === "accepted";
}
