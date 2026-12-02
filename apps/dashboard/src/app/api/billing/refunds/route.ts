import { rateLimitKey, rateLimitedJsonResponse, takeRateLimitToken } from "@growexa/security/rate-limit";
import { RefundService } from "@growexa/billing/refunds";
import { isLiveChargesAllowed } from "@growexa/billing/gates";
import { isFeatureEnabled } from "@/lib/feature-flags";

export const runtime = "nodejs";

/** Process-local refund service for sandbox; durable store is billing_refunds via service role when wired. */
const refunds = new RefundService();

export async function POST(request: Request) {
  if (!isFeatureEnabled("billingLive")) {
    return Response.json({ ok: false, error: "billing_gated" }, { status: 503 });
  }

  const clientIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "unknown";
  const rl = takeRateLimitToken(rateLimitKey({ scope: "billing-refund", ip: clientIp }), 20);
  if (!rl.allowed) return rateLimitedJsonResponse(rl);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const envelope = body as {
    invoiceOrgId?: string;
    maxRefundableMinor?: number;
    alreadyRefundedMinor?: number;
    paymentCapturedAtMs?: number;
    request?: unknown;
  };

  if (
    typeof envelope.invoiceOrgId !== "string" ||
    typeof envelope.maxRefundableMinor !== "number" ||
    typeof envelope.paymentCapturedAtMs !== "number"
  ) {
    return Response.json({ ok: false, error: "invalid_input" }, { status: 400 });
  }

  const result = refunds.request({
    raw: envelope.request,
    invoiceOrgId: envelope.invoiceOrgId,
    maxRefundableMinor: envelope.maxRefundableMinor,
    alreadyRefundedMinor: envelope.alreadyRefundedMinor ?? 0,
    paymentCapturedAtMs: envelope.paymentCapturedAtMs,
    liveChargesAllowed: isLiveChargesAllowed(),
  });

  if (!result.ok) {
    return Response.json({ ok: false, error: result.errorCode }, { status: result.status });
  }

  return Response.json({
    ok: true,
    refund: {
      id: result.refund.id,
      status: result.refund.status,
      amountMinor: result.refund.amountMinor,
      duplicate: result.duplicate,
    },
  });
}
