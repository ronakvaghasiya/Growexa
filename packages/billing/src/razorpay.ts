import { createHmac, timingSafeEqual } from "node:crypto";
import { hmacSha256Hex, safeEqualHex, sha256Hex } from "@growexa/security/crypto";
import {
  assertChargeAllowed,
  evaluateBillingGates,
  type BillingEnv,
} from "./gates";
import type { Money } from "./types";

export type RazorpayCredentials = {
  keyId: string;
  keySecret: string;
  webhookSecret?: string;
};

export type CreateOrderInput = {
  amount: Money;
  receipt: string;
  notes?: Record<string, string>;
  idempotencyKey: string;
};

export type RazorpayOrder = {
  id: string;
  amount: number;
  currency: string;
  receipt: string;
  status: "created" | "attempted" | "paid";
  mock: boolean;
};

export type PaymentSignatureInput = {
  orderId: string;
  paymentId: string;
  signature: string;
  keySecret: string;
};

/** Razorpay checkout signature: HMAC_SHA256(order_id|payment_id, key_secret) as hex. */
export function verifyPaymentSignature(input: PaymentSignatureInput): boolean {
  if (!input.orderId || !input.paymentId || !input.signature || !input.keySecret) {
    return false;
  }
  const payload = `${input.orderId}|${input.paymentId}`;
  const expected = createHmac("sha256", input.keySecret).update(payload).digest("hex");
  try {
    const a = Buffer.from(expected, "hex");
    const b = Buffer.from(input.signature.trim().toLowerCase(), "hex");
    if (a.length !== b.length || a.length === 0) return false;
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

/** Razorpay webhook: X-Razorpay-Signature = HMAC_SHA256(rawBody, webhook_secret) hex. */
export function verifyWebhookSignature(input: {
  rawBody: string | Buffer;
  signatureHeader: string | null;
  webhookSecret: string;
}): boolean {
  if (!input.signatureHeader || !input.webhookSecret) return false;
  const expected = hmacSha256Hex(input.webhookSecret, input.rawBody).toLowerCase();
  return safeEqualHex(expected, input.signatureHeader.trim().toLowerCase());
}

export function resolveCredentials(env: BillingEnv = process.env): RazorpayCredentials | null {
  const keyId = env.RAZORPAY_KEY_ID?.trim();
  const keySecret = env.RAZORPAY_KEY_SECRET?.trim();
  if (!keyId || !keySecret) return null;
  return {
    keyId,
    keySecret,
    webhookSecret: env.RAZORPAY_WEBHOOK_SECRET?.trim() || undefined,
  };
}

const mockOrders = new Map<string, RazorpayOrder>();

/** Deterministic mock order id for sandbox without network. */
export function mockOrderId(idempotencyKey: string): string {
  return `order_mock_${sha256Hex(idempotencyKey).slice(0, 14)}`;
}

/**
 * Create checkout order. Live HTTP only when liveChargesAllowed.
 * Sandbox uses local mock orders (no network, no live charges).
 */
export async function createCheckoutOrder(
  input: CreateOrderInput,
  env: BillingEnv = process.env,
  fetchImpl: typeof fetch = fetch,
): Promise<
  | { ok: true; order: RazorpayOrder; keyId: string }
  | { ok: false; errorCode: string; status: number }
> {
  const gates = evaluateBillingGates(env);
  const creds = resolveCredentials(env);
  if (!creds) {
    return { ok: false, errorCode: "razorpay_unconfigured", status: 503 };
  }

  if (input.amount.currency !== "INR") {
    return { ok: false, errorCode: "unsupported_currency", status: 400 };
  }
  if (!Number.isInteger(input.amount.amountMinor) || input.amount.amountMinor <= 0) {
    return { ok: false, errorCode: "invalid_amount", status: 400 };
  }
  if (!input.idempotencyKey.trim()) {
    return { ok: false, errorCode: "missing_idempotency_key", status: 400 };
  }

  try {
    if (gates.liveChargesAllowed) {
      assertChargeAllowed(env, "live");
      const auth = Buffer.from(`${creds.keyId}:${creds.keySecret}`).toString("base64");
      const res = await fetchImpl("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/json",
          "X-Idempotency-Key": input.idempotencyKey,
        },
        body: JSON.stringify({
          amount: input.amount.amountMinor,
          currency: input.amount.currency,
          receipt: input.receipt.slice(0, 40),
          notes: input.notes ?? {},
        }),
      });
      if (!res.ok) {
        return { ok: false, errorCode: "provider_order_failed", status: 502 };
      }
      const body = (await res.json()) as { id: string; amount: number; currency: string; receipt: string; status: string };
      return {
        ok: true,
        keyId: creds.keyId,
        order: {
          id: body.id,
          amount: body.amount,
          currency: body.currency,
          receipt: body.receipt,
          status: (body.status as RazorpayOrder["status"]) ?? "created",
          mock: false,
        },
      };
    }

    assertChargeAllowed(env, "sandbox");
    const existing = mockOrders.get(input.idempotencyKey);
    if (existing) {
      return { ok: true, keyId: creds.keyId, order: existing };
    }
    const order: RazorpayOrder = {
      id: mockOrderId(input.idempotencyKey),
      amount: input.amount.amountMinor,
      currency: input.amount.currency,
      receipt: input.receipt.slice(0, 40),
      status: "created",
      mock: true,
    };
    mockOrders.set(input.idempotencyKey, order);
    return { ok: true, keyId: creds.keyId, order };
  } catch (err) {
    const code = err instanceof Error ? err.message : "order_failed";
    if (code === "live_charges_gated" || code === "sandbox_checkout_gated") {
      return { ok: false, errorCode: code, status: 503 };
    }
    return { ok: false, errorCode: "order_failed", status: 500 };
  }
}

export function resetMockOrders() {
  mockOrders.clear();
}

/** Sign a mock payment for sandbox confirmation tests. */
export function signMockPayment(orderId: string, paymentId: string, keySecret: string): string {
  return createHmac("sha256", keySecret).update(`${orderId}|${paymentId}`).digest("hex");
}
