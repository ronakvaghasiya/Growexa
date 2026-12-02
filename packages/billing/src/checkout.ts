import { z } from "zod";
import type { BillingEnv } from "./gates";
import { arePricesApproved, evaluateBillingGates } from "./gates";
import { assertPlanPriceForCheckout, getPlanById } from "./plans";
import { createCheckoutOrder, verifyPaymentSignature, type RazorpayOrder } from "./razorpay";
import type { BillingInterval, Money } from "./types";
import { money } from "./money";

export const checkoutInitSchema = z.object({
  organizationId: z.string().uuid(),
  planVersionId: z.string().min(1).max(80),
  interval: z.enum(["month", "year"]),
  idempotencyKey: z.string().min(8).max(160),
  actorUserId: z.string().uuid().optional(),
});

export type CheckoutInitInput = z.infer<typeof checkoutInitSchema>;

export type CheckoutInitResult =
  | {
      ok: true;
      order: RazorpayOrder;
      keyId: string;
      planVersionId: string;
      amount: Money;
      interval: BillingInterval;
      pricesApproved: boolean;
      renewalTerms: string;
    }
  | { ok: false; errorCode: string; status: number };

export const checkoutConfirmSchema = z.object({
  organizationId: z.string().uuid(),
  planVersionId: z.string().min(1).max(80),
  orderId: z.string().min(1).max(80),
  paymentId: z.string().min(1).max(80),
  signature: z.string().min(1).max(128),
  idempotencyKey: z.string().min(8).max(160),
});

export type CheckoutConfirmInput = z.infer<typeof checkoutConfirmSchema>;

export type CheckoutConfirmResult =
  | {
      ok: true;
      entitlementActivate: boolean;
      subscriptionStatus: "active" | "incomplete";
      verified: true;
    }
  | { ok: false; errorCode: string; status: number; entitlementActivate: false };

function renewalTerms(interval: BillingInterval): string {
  return interval === "year"
    ? "Annual renewal at the then-current approved plan price; cancel before period end to stop renewal. No hidden fees."
    : "Monthly renewal at the then-current approved plan price; cancel before period end to stop renewal. No hidden fees.";
}

/**
 * Server-authoritative checkout initiation.
 * Computes amount from plan catalog — never trusts client amount.
 * Live charges require approved prices; sandbox may run with draft catalog when keys exist.
 */
export async function initiateCheckout(
  raw: unknown,
  env: BillingEnv = process.env,
): Promise<CheckoutInitResult> {
  const parsed = checkoutInitSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, errorCode: "invalid_input", status: 400 };
  }
  const input = parsed.data;
  const plan = getPlanById(input.planVersionId);
  if (!plan || plan.interval !== input.interval) {
    return { ok: false, errorCode: "plan_not_found", status: 404 };
  }

  const gates = evaluateBillingGates(env);
  const requireApproved = gates.liveChargesAllowed || arePricesApproved(env);
  try {
    assertPlanPriceForCheckout(plan, requireApproved);
  } catch (err) {
    const code = err instanceof Error ? err.message : "plan_invalid";
    return { ok: false, errorCode: code, status: 403 };
  }

  if (!gates.sandboxCheckoutAllowed && !gates.liveChargesAllowed) {
    return { ok: false, errorCode: "payments_unconfigured", status: 503 };
  }

  const amount = money(plan.amountMinor, plan.currency);
  const orderResult = await createCheckoutOrder(
    {
      amount,
      receipt: `gx_${input.organizationId.replace(/-/g, "").slice(0, 12)}`,
      notes: {
        organization_id: input.organizationId,
        plan_version_id: plan.id,
        interval: plan.interval,
      },
      idempotencyKey: input.idempotencyKey,
    },
    env,
  );

  if (!orderResult.ok) {
    return { ok: false, errorCode: orderResult.errorCode, status: orderResult.status };
  }

  if (orderResult.order.amount !== plan.amountMinor) {
    return { ok: false, errorCode: "amount_mismatch", status: 500 };
  }

  return {
    ok: true,
    order: orderResult.order,
    keyId: orderResult.keyId,
    planVersionId: plan.id,
    amount,
    interval: plan.interval,
    pricesApproved: plan.pricesApproved && gates.pricesApproved,
    renewalTerms: renewalTerms(plan.interval),
  };
}

/**
 * Confirm payment only after signature verify.
 * Never grants entitlement from client callback alone — signature required.
 */
export function confirmCheckout(
  raw: unknown,
  keySecret: string | undefined,
): CheckoutConfirmResult {
  const parsed = checkoutConfirmSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, errorCode: "invalid_input", status: 400, entitlementActivate: false };
  }
  if (!keySecret) {
    return { ok: false, errorCode: "razorpay_unconfigured", status: 503, entitlementActivate: false };
  }

  const input = parsed.data;
  const plan = getPlanById(input.planVersionId);
  if (!plan) {
    return { ok: false, errorCode: "plan_not_found", status: 404, entitlementActivate: false };
  }

  const valid = verifyPaymentSignature({
    orderId: input.orderId,
    paymentId: input.paymentId,
    signature: input.signature,
    keySecret,
  });
  if (!valid) {
    return { ok: false, errorCode: "invalid_signature", status: 401, entitlementActivate: false };
  }

  return {
    ok: true,
    entitlementActivate: true,
    subscriptionStatus: "active",
    verified: true,
  };
}
