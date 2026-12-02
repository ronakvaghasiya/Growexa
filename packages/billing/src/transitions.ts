import { z } from "zod";
import { getPlanById, isDowngrade, isUpgrade } from "./plans";
import { money, prorateRemaining } from "./money";
import type { Money, SubscriptionRecord } from "./types";

export const upgradePreviewSchema = z.object({
  organizationId: z.string().uuid(),
  subscriptionId: z.string().uuid(),
  targetPlanVersionId: z.string().min(1).max(80),
  nowMs: z.number().int().positive().optional(),
});

export type UpgradePreview = {
  fromPlanVersionId: string;
  toPlanVersionId: string;
  proratedCharge: Money;
  creditRemaining: Money;
  netCharge: Money;
  confirmationRequired: true;
  message: string;
};

export type TransitionResult<T> =
  | { ok: true; data: T }
  | { ok: false; errorCode: string; status: number };

/**
 * Server-authoritative upgrade preview. Entitlements change only after verified payment event.
 */
export function previewUpgrade(
  subscription: SubscriptionRecord,
  currentPlanVersionId: string,
  raw: unknown,
): TransitionResult<UpgradePreview> {
  const parsed = upgradePreviewSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, errorCode: "invalid_input", status: 400 };

  if (subscription.organizationId !== parsed.data.organizationId) {
    return { ok: false, errorCode: "tenant_mismatch", status: 403 };
  }
  if (subscription.id !== parsed.data.subscriptionId) {
    return { ok: false, errorCode: "subscription_mismatch", status: 404 };
  }
  if (subscription.status !== "active" && subscription.status !== "trialing") {
    return { ok: false, errorCode: "subscription_not_active", status: 409 };
  }

  const from = getPlanById(currentPlanVersionId);
  const to = getPlanById(parsed.data.targetPlanVersionId);
  if (!from || !to) return { ok: false, errorCode: "plan_not_found", status: 404 };
  if (!isUpgrade(from, to)) return { ok: false, errorCode: "not_an_upgrade", status: 400 };

  const nowMs = parsed.data.nowMs ?? Date.now();
  const periodStartMs = Date.parse(subscription.currentPeriodStart);
  const periodEndMs = Date.parse(subscription.currentPeriodEnd);
  const creditRemaining = prorateRemaining({
    fullPeriodAmount: money(from.amountMinor, from.currency),
    periodStartMs,
    periodEndMs,
    nowMs,
  });
  const targetRemaining = prorateRemaining({
    fullPeriodAmount: money(to.amountMinor, to.currency),
    periodStartMs,
    periodEndMs,
    nowMs,
  });
  const net = Math.max(0, targetRemaining.amountMinor - creditRemaining.amountMinor);

  return {
    ok: true,
    data: {
      fromPlanVersionId: from.id,
      toPlanVersionId: to.id,
      proratedCharge: money(targetRemaining.amountMinor, to.currency),
      creditRemaining,
      netCharge: money(net, to.currency),
      confirmationRequired: true,
      message: `Upgrade requires explicit confirmation of ${net} ${to.currency} minor units (prorated). Entitlements activate only after verified payment.`,
    },
  };
}

export const downgradeSchema = z.object({
  organizationId: z.string().uuid(),
  subscriptionId: z.string().uuid(),
  targetPlanVersionId: z.string().min(1).max(80),
});

export type DowngradeSchedule = {
  pendingPlanVersionId: string;
  effectiveAt: string;
  currentAccessPreservedUntil: string;
  silentCharge: false;
  message: string;
};

/** Schedule downgrade at period end — preserve paid access until expiry; no silent charges. */
export function scheduleDowngrade(
  subscription: SubscriptionRecord,
  currentPlanVersionId: string,
  raw: unknown,
): TransitionResult<DowngradeSchedule> {
  const parsed = downgradeSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, errorCode: "invalid_input", status: 400 };
  if (subscription.organizationId !== parsed.data.organizationId) {
    return { ok: false, errorCode: "tenant_mismatch", status: 403 };
  }
  if (subscription.id !== parsed.data.subscriptionId) {
    return { ok: false, errorCode: "subscription_mismatch", status: 404 };
  }
  if (subscription.status !== "active" && subscription.status !== "trialing") {
    return { ok: false, errorCode: "subscription_not_active", status: 409 };
  }

  const from = getPlanById(currentPlanVersionId);
  const to = getPlanById(parsed.data.targetPlanVersionId);
  if (!from || !to) return { ok: false, errorCode: "plan_not_found", status: 404 };
  if (!isDowngrade(from, to)) return { ok: false, errorCode: "not_a_downgrade", status: 400 };

  return {
    ok: true,
    data: {
      pendingPlanVersionId: to.id,
      effectiveAt: subscription.currentPeriodEnd,
      currentAccessPreservedUntil: subscription.currentPeriodEnd,
      silentCharge: false,
      message: `Downgrade to ${to.name} scheduled for ${subscription.currentPeriodEnd}. Current entitlements preserved until then. No charge for downgrade.`,
    },
  };
}

export const cancelSchema = z.object({
  organizationId: z.string().uuid(),
  subscriptionId: z.string().uuid(),
  confirm: z.literal(true),
});

export type CancelResult = {
  status: "canceling";
  cancelAtPeriodEnd: true;
  accessExpiresAt: string;
  renewalStopped: true;
  message: string;
};

/** Idempotent cancel-at-period-end. Access expiry = current period end. */
export function cancelSubscription(
  subscription: SubscriptionRecord,
  raw: unknown,
): TransitionResult<CancelResult> {
  const parsed = cancelSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, errorCode: "invalid_input", status: 400 };
  if (subscription.organizationId !== parsed.data.organizationId) {
    return { ok: false, errorCode: "tenant_mismatch", status: 403 };
  }
  if (subscription.id !== parsed.data.subscriptionId) {
    return { ok: false, errorCode: "subscription_mismatch", status: 404 };
  }

  if (subscription.status === "canceled" || subscription.status === "expired") {
    return {
      ok: true,
      data: {
        status: "canceling",
        cancelAtPeriodEnd: true,
        accessExpiresAt: subscription.currentPeriodEnd,
        renewalStopped: true,
        message: "Already canceled — idempotent no-op.",
      },
    };
  }

  if (subscription.cancelAtPeriodEnd && subscription.status === "canceling") {
    return {
      ok: true,
      data: {
        status: "canceling",
        cancelAtPeriodEnd: true,
        accessExpiresAt: subscription.currentPeriodEnd,
        renewalStopped: true,
        message: "Cancellation already scheduled — idempotent no-op.",
      },
    };
  }

  if (subscription.status !== "active" && subscription.status !== "trialing" && subscription.status !== "past_due") {
    return { ok: false, errorCode: "subscription_not_cancelable", status: 409 };
  }

  return {
    ok: true,
    data: {
      status: "canceling",
      cancelAtPeriodEnd: true,
      accessExpiresAt: subscription.currentPeriodEnd,
      renewalStopped: true,
      message: `Renewal will stop. Access remains until ${subscription.currentPeriodEnd}.`,
    },
  };
}
