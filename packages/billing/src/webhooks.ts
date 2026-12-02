import { sha256Hex } from "@growexa/security/crypto";
import { verifyWebhookSignature } from "./razorpay";

export type WebhookIngestResult =
  | {
      ok: true;
      status: "accepted" | "duplicate";
      providerEventId: string;
      payloadHash: string;
      eventType: string;
      organizationId: string | null;
      paymentId: string | null;
      orderId: string | null;
      subscriptionId: string | null;
      shouldReconcile: boolean;
    }
  | { ok: false; errorCode: string; status: number };

type RazorpayWebhookPayload = {
  event?: string;
  payload?: {
    payment?: { entity?: Record<string, unknown> };
    order?: { entity?: Record<string, unknown> };
    subscription?: { entity?: Record<string, unknown> };
    refund?: { entity?: Record<string, unknown> };
  };
  /** Some payloads nest account id etc. */
  [key: string]: unknown;
};

function asString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

/**
 * Verify signature on raw body, persist-before-process contract via alreadySeen,
 * and extract reconciliation fields. Invalid signatures denied.
 */
export function ingestRazorpayWebhook(input: {
  rawBody: string;
  signatureHeader: string | null;
  webhookSecret: string | undefined;
  alreadySeen: boolean;
  /** Optional durable event id override when payload lacks one */
  providerEventIdHint?: string | null;
}): WebhookIngestResult {
  if (!input.webhookSecret) {
    return { ok: false, errorCode: "webhook_unconfigured", status: 503 };
  }
  if (
    !verifyWebhookSignature({
      rawBody: input.rawBody,
      signatureHeader: input.signatureHeader,
      webhookSecret: input.webhookSecret,
    })
  ) {
    return { ok: false, errorCode: "invalid_signature", status: 401 };
  }

  let parsed: RazorpayWebhookPayload;
  try {
    parsed = JSON.parse(input.rawBody) as RazorpayWebhookPayload;
  } catch {
    return { ok: false, errorCode: "invalid_json", status: 400 };
  }

  const eventType = asString(parsed.event);
  if (!eventType) {
    return { ok: false, errorCode: "missing_event_type", status: 400 };
  }

  const payment = parsed.payload?.payment?.entity ?? {};
  const order = parsed.payload?.order?.entity ?? {};
  const subscription = parsed.payload?.subscription?.entity ?? {};
  const refund = parsed.payload?.refund?.entity ?? {};

  const paymentId = asString(payment.id) ?? asString(refund.payment_id);
  const orderId = asString(order.id) ?? asString(payment.order_id);
  const subscriptionId = asString(subscription.id) ?? asString(payment.subscription_id);

  const notes = (payment.notes ?? order.notes ?? {}) as Record<string, unknown>;
  const organizationId = asString(notes.organization_id);

  const providerEventId =
    input.providerEventIdHint?.trim() ||
    asString(payment.id) ||
    asString(refund.id) ||
    asString(subscription.id) ||
    `${eventType}:${sha256Hex(input.rawBody).slice(0, 24)}`;

  const payloadHash = sha256Hex(input.rawBody);

  if (input.alreadySeen) {
    return {
      ok: true,
      status: "duplicate",
      providerEventId,
      payloadHash,
      eventType,
      organizationId,
      paymentId,
      orderId,
      subscriptionId,
      shouldReconcile: false,
    };
  }

  const shouldReconcile = /payment\.(captured|failed)|subscription\.|refund\./.test(eventType);

  return {
    ok: true,
    status: "accepted",
    providerEventId,
    payloadHash,
    eventType,
    organizationId,
    paymentId,
    orderId,
    subscriptionId,
    shouldReconcile,
  };
}

/** Map provider event → subscription status reconciliation. */
export function reconcileSubscriptionStatus(eventType: string): {
  status: "active" | "past_due" | "canceled" | "expired" | null;
  revokeEntitlement: boolean;
} {
  switch (eventType) {
    case "payment.captured":
    case "subscription.activated":
    case "subscription.charged":
      return { status: "active", revokeEntitlement: false };
    case "payment.failed":
    case "subscription.pending":
      return { status: "past_due", revokeEntitlement: false };
    case "subscription.cancelled":
    case "subscription.completed":
      return { status: "canceled", revokeEntitlement: true };
    case "subscription.halted":
      return { status: "expired", revokeEntitlement: true };
    default:
      return { status: null, revokeEntitlement: false };
  }
}
