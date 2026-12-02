import { z } from "zod";
import type { RefundStatus } from "./types";

export const refundRequestSchema = z.object({
  organizationId: z.string().uuid(),
  invoiceId: z.string().uuid(),
  paymentId: z.string().min(1).max(80),
  amountMinor: z.number().int().positive(),
  currency: z.literal("INR"),
  reason: z.string().min(3).max(500),
  idempotencyKey: z.string().min(8).max(160),
});

export type RefundRequest = z.infer<typeof refundRequestSchema>;

export type RefundRecord = RefundRequest & {
  id: string;
  status: RefundStatus;
  createdAt: string;
  maxRefundableMinor: number;
};

export type RefundDecision =
  | { ok: true; refund: RefundRecord; duplicate: boolean }
  | { ok: false; errorCode: string; status: number };

const MAX_REFUND_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

/**
 * Refund request flow — no live provider calls here.
 * Enforces amount ≤ maxRefundable, idempotency, tenant match.
 */
export class RefundService {
  private byIdem = new Map<string, RefundRecord>();
  private seq = 0;

  request(input: {
    raw: unknown;
    invoiceOrgId: string;
    maxRefundableMinor: number;
    alreadyRefundedMinor: number;
    paymentCapturedAtMs: number;
    nowMs?: number;
    liveChargesAllowed: boolean;
  }): RefundDecision {
    const parsed = refundRequestSchema.safeParse(input.raw);
    if (!parsed.success) return { ok: false, errorCode: "invalid_input", status: 400 };

    const req = parsed.data;
    if (req.organizationId !== input.invoiceOrgId) {
      return { ok: false, errorCode: "tenant_mismatch", status: 403 };
    }

    const idk = `${req.organizationId}|${req.idempotencyKey}`;
    const existing = this.byIdem.get(idk);
    if (existing) {
      return { ok: true, refund: existing, duplicate: true };
    }

    const nowMs = input.nowMs ?? Date.now();
    if (nowMs - input.paymentCapturedAtMs > MAX_REFUND_WINDOW_MS) {
      return { ok: false, errorCode: "refund_window_exceeded", status: 409 };
    }

    const remaining = input.maxRefundableMinor - input.alreadyRefundedMinor;
    if (remaining <= 0) {
      return { ok: false, errorCode: "already_fully_refunded", status: 409 };
    }
    if (req.amountMinor > remaining) {
      return { ok: false, errorCode: "refund_exceeds_limit", status: 400 };
    }

    // Never auto-execute live refunds without provider live gate
    const status: RefundStatus = input.liveChargesAllowed ? "approved" : "requested";

    this.seq += 1;
    const refund: RefundRecord = {
      ...req,
      id: `refund_${this.seq}`,
      status,
      createdAt: new Date(nowMs).toISOString(),
      maxRefundableMinor: remaining,
    };
    this.byIdem.set(idk, refund);
    return { ok: true, refund, duplicate: false };
  }

  reset() {
    this.byIdem.clear();
    this.seq = 0;
  }
}
