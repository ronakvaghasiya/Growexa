import { rateLimitKey, rateLimitedJsonResponse, takeRateLimitToken } from "@growexa/security/rate-limit";
import { initiateCheckout, confirmCheckout } from "@growexa/billing/checkout";
import { evaluateBillingGates, resolveCredentials } from "@growexa/billing";
import { isFeatureEnabled } from "@/lib/feature-flags";

export const runtime = "nodejs";

function clientIp(request: Request) {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "unknown"
  );
}

/** Initiate monthly/annual checkout — server computes amount; fail-closed without keys. */
export async function POST(request: Request) {
  if (!isFeatureEnabled("billingLive")) {
    return Response.json({ ok: false, error: "billing_gated" }, { status: 503 });
  }

  const rl = takeRateLimitToken(rateLimitKey({ scope: "billing-checkout", ip: clientIp(request) }), 30);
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

  const result = await initiateCheckout(body);
  if (!result.ok) {
    return Response.json({ ok: false, error: result.errorCode }, { status: result.status });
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

/** Confirm checkout — entitlement only after signature verify. */
export async function PUT(request: Request) {
  if (!isFeatureEnabled("billingLive")) {
    return Response.json({ ok: false, error: "billing_gated" }, { status: 503 });
  }

  const rl = takeRateLimitToken(rateLimitKey({ scope: "billing-confirm", ip: clientIp(request) }), 30);
  if (!rl.allowed) return rateLimitedJsonResponse(rl);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const creds = resolveCredentials();
  const result = confirmCheckout(body, creds?.keySecret);
  if (!result.ok) {
    return Response.json(
      { ok: false, error: result.errorCode, entitlementActivate: false },
      { status: result.status },
    );
  }

  return Response.json({
    ok: true,
    entitlementActivate: result.entitlementActivate,
    subscriptionStatus: result.subscriptionStatus,
  });
}
