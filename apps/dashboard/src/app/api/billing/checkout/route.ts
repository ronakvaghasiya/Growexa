import { can } from "@growexa/auth";
import { createServiceRoleClient } from "@growexa/auth/supabase/server";
import { rateLimitKey, rateLimitedJsonResponse, takeRateLimitToken } from "@growexa/security/rate-limit";
import { initiateCheckout, confirmCheckout } from "@growexa/billing/checkout";
import { evaluateBillingGates, resolveCredentials } from "@growexa/billing";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { buildPrincipal } from "@/lib/nav";
import { dashboardSupabaseReady, getDashboardSupabaseConfig } from "@/lib/supabase";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const runtime = "nodejs";

function clientIp(request: Request) {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "unknown"
  );
}

/** Initiate monthly/annual checkout — session org; server computes amount; fail-closed without keys. */
export async function POST(request: Request) {
  if (!isFeatureEnabled("billingLive")) {
    return Response.json({ ok: false, error: "billing_gated" }, { status: 503 });
  }

  const workspace = await requireDashboardWorkspace("/app/billing");
  const principal = buildPrincipal({
    orgRole: workspace.active.role,
    selfServeRole: workspace.active.organization.orgType,
    emailVerified: workspace.emailVerified,
  });
  if (!can(principal, "org:manage")) {
    return Response.json({ ok: false, error: "forbidden" }, { status: 403 });
  }

  const rl = takeRateLimitToken(
    rateLimitKey({
      scope: "billing-checkout",
      organizationId: workspace.active.organizationId,
      ip: clientIp(request),
    }),
    30,
  );
  if (!rl.allowed) return rateLimitedJsonResponse(rl);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const gates = evaluateBillingGates();
  if (!gates.sandboxCheckoutAllowed && !gates.liveChargesAllowed) {
    return Response.json(
      { ok: false, error: "payments_unconfigured", reasons: gates.reasons },
      { status: 503 },
    );
  }

  const raw = (body ?? {}) as Record<string, unknown>;
  const result = await initiateCheckout({
    ...raw,
    organizationId: workspace.active.organizationId,
    actorUserId: workspace.userId,
  });
  if (!result.ok) {
    return Response.json({ ok: false, error: result.errorCode }, { status: result.status });
  }

  if (dashboardSupabaseReady() && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const admin = createServiceRoleClient(getDashboardSupabaseConfig());
    const { error: orderError } = await admin.from("billing_checkout_orders").insert({
      organization_id: workspace.active.organizationId,
      provider: "razorpay",
      provider_order_id: result.order.id,
      plan_version_id: result.planVersionId,
      amount_minor: result.amount.amountMinor,
      currency: result.amount.currency,
      status: "created",
      idempotency_key: typeof raw.idempotencyKey === "string" ? raw.idempotencyKey : result.order.id,
      actor_user_id: workspace.userId,
    });
    if (orderError && orderError.code !== "23505") {
      return Response.json({ ok: false, error: "persist_failed" }, { status: 500 });
    }
  }

  return Response.json({
    ok: true,
    orderId: result.order.id,
    amountMinor: result.amount.amountMinor,
    currency: result.amount.currency,
    keyId: result.keyId,
    planVersionId: result.planVersionId,
    interval: result.interval,
    pricesApproved: result.pricesApproved,
    renewalTerms: result.renewalTerms,
    mock: result.order.mock,
  });
}

/** Confirm checkout — entitlement only after signature verify; session org enforced. */
export async function PUT(request: Request) {
  if (!isFeatureEnabled("billingLive")) {
    return Response.json({ ok: false, error: "billing_gated" }, { status: 503 });
  }

  const workspace = await requireDashboardWorkspace("/app/billing");
  const principal = buildPrincipal({
    orgRole: workspace.active.role,
    selfServeRole: workspace.active.organization.orgType,
    emailVerified: workspace.emailVerified,
  });
  if (!can(principal, "org:manage")) {
    return Response.json({ ok: false, error: "forbidden" }, { status: 403 });
  }

  const rl = takeRateLimitToken(
    rateLimitKey({
      scope: "billing-confirm",
      organizationId: workspace.active.organizationId,
      ip: clientIp(request),
    }),
    30,
  );
  if (!rl.allowed) return rateLimitedJsonResponse(rl);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const raw = (body ?? {}) as Record<string, unknown>;
  const creds = resolveCredentials();
  const result = confirmCheckout(
    {
      ...raw,
      organizationId: workspace.active.organizationId,
    },
    creds?.keySecret,
  );
  if (!result.ok) {
    return Response.json(
      { ok: false, error: result.errorCode, entitlementActivate: false },
      { status: result.status },
    );
  }

  if (dashboardSupabaseReady() && process.env.SUPABASE_SERVICE_ROLE_KEY && result.entitlementActivate) {
    const admin = createServiceRoleClient(getDashboardSupabaseConfig());
    const orderId = typeof raw.orderId === "string" ? raw.orderId : "";
    const planVersionId = typeof raw.planVersionId === "string" ? raw.planVersionId : "";
    const idempotencyKey =
      typeof raw.idempotencyKey === "string" ? raw.idempotencyKey : `confirm:${orderId}`;
    const periodStart = new Date();
    const periodEnd = new Date(periodStart);
    periodEnd.setUTCMonth(periodEnd.getUTCMonth() + 1);

    const { error: subError } = await admin.from("billing_subscriptions").upsert(
      {
        organization_id: workspace.active.organizationId,
        plan_version_id: planVersionId,
        status: result.subscriptionStatus,
        provider: "razorpay",
        provider_subscription_id: orderId,
        idempotency_key: idempotencyKey,
        current_period_start: periodStart.toISOString(),
        current_period_end: periodEnd.toISOString(),
      },
      { onConflict: "organization_id,idempotency_key" },
    );
    if (subError && subError.code !== "23505") {
      return Response.json({ ok: false, error: "subscription_persist_failed" }, { status: 500 });
    }

    const { error: orderUpdateError } = await admin
      .from("billing_checkout_orders")
      .update({ status: "paid" })
      .eq("organization_id", workspace.active.organizationId)
      .eq("provider_order_id", orderId);
    if (orderUpdateError) {
      return Response.json({ ok: false, error: "order_update_failed" }, { status: 500 });
    }
  }

  return Response.json({
    ok: true,
    entitlementActivate: result.entitlementActivate,
    subscriptionStatus: result.subscriptionStatus,
  });
}
