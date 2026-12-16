import { can } from "@growexa/auth";
import { createServiceRoleClient } from "@growexa/auth/supabase/server";
import { rateLimitKey, rateLimitedJsonResponse, takeRateLimitToken } from "@growexa/security/rate-limit";
import { RefundService } from "@growexa/billing/refunds";
import { isLiveChargesAllowed } from "@growexa/billing/gates";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { buildPrincipal } from "@/lib/nav";
import { dashboardSupabaseReady, getDashboardSupabaseConfig } from "@/lib/supabase";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const runtime = "nodejs";

const refunds = new RefundService();

/**
 * Refund request — session + org-scoped invoice lookup.
 * Never trusts client-supplied organizationId / maxRefundable / alreadyRefunded.
 * Persists via service role (RLS denies client writes on billing_refunds).
 */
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
  if (!dashboardSupabaseReady() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return Response.json({ ok: false, error: "supabase_unconfigured" }, { status: 503 });
  }

  const clientIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "unknown";
  const rl = takeRateLimitToken(
    rateLimitKey({
      scope: "billing-refund",
      organizationId: workspace.active.organizationId,
      ip: clientIp,
    }),
    20,
  );
  if (!rl.allowed) return rateLimitedJsonResponse(rl);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const envelope = (body ?? {}) as Record<string, unknown>;
  const invoiceId = typeof envelope.invoiceId === "string" ? envelope.invoiceId : "";
  if (!invoiceId) {
    return Response.json({ ok: false, error: "invalid_input" }, { status: 400 });
  }

  const admin = createServiceRoleClient(getDashboardSupabaseConfig());
  const { data: invoice, error: invoiceError } = await admin
    .from("billing_invoices")
    .select("id, organization_id, total_minor, status, paid_at")
    .eq("id", invoiceId)
    .eq("organization_id", workspace.active.organizationId)
    .maybeSingle();

  if (invoiceError) {
    return Response.json({ ok: false, error: "invoice_lookup_failed" }, { status: 500 });
  }
  if (!invoice) {
    return Response.json({ ok: false, error: "invoice_not_found" }, { status: 404 });
  }

  const inv = invoice as {
    id: string;
    organization_id: string;
    total_minor: number;
    status: string;
    paid_at: string | null;
  };

  if (!inv.paid_at || inv.status !== "paid") {
    return Response.json({ ok: false, error: "invoice_not_refundable" }, { status: 400 });
  }

  const { data: priorRefunds, error: refundLookupError } = await admin
    .from("billing_refunds")
    .select("amount_minor, status")
    .eq("invoice_id", inv.id)
    .eq("organization_id", workspace.active.organizationId);

  if (refundLookupError) {
    return Response.json({ ok: false, error: "refund_lookup_failed" }, { status: 500 });
  }

  const alreadyRefundedMinor = ((priorRefunds ?? []) as Array<{ amount_minor: number; status: string }>)
    .filter((r) => ["succeeded", "processing", "approved", "requested"].includes(r.status))
    .reduce((sum, r) => sum + (r.amount_minor ?? 0), 0);

  // Force tenant + invoice identity from session/DB — ignore client org/invoice claims
  const rawRequest = {
    ...(typeof envelope === "object" && envelope ? envelope : {}),
    organizationId: workspace.active.organizationId,
    invoiceId: inv.id,
  };

  const result = refunds.request({
    raw: rawRequest,
    invoiceOrgId: workspace.active.organizationId,
    maxRefundableMinor: inv.total_minor,
    alreadyRefundedMinor,
    paymentCapturedAtMs: new Date(inv.paid_at).getTime(),
    liveChargesAllowed: isLiveChargesAllowed(),
  });

  if (!result.ok) {
    return Response.json({ ok: false, error: result.errorCode }, { status: result.status });
  }

  if (result.duplicate) {
    return Response.json({
      ok: true,
      duplicate: true,
      refundId: result.refund.id,
      amountMinor: result.refund.amountMinor,
      status: result.refund.status,
    });
  }

  const { data: persisted, error: persistError } = await admin
    .from("billing_refunds")
    .insert({
      organization_id: workspace.active.organizationId,
      invoice_id: inv.id,
      payment_id: result.refund.paymentId,
      amount_minor: result.refund.amountMinor,
      currency: "INR",
      reason: result.refund.reason,
      status: result.refund.status,
      idempotency_key: result.refund.idempotencyKey,
    })
    .select("id")
    .single();

  if (persistError || !persisted) {
    // Unique idempotency → treat as duplicate
    if (persistError?.code === "23505") {
      return Response.json({
        ok: true,
        duplicate: true,
        amountMinor: result.refund.amountMinor,
        status: result.refund.status,
      });
    }
    return Response.json({ ok: false, error: "persist_failed" }, { status: 500 });
  }

  return Response.json({
    ok: true,
    refundId: (persisted as { id: string }).id,
    amountMinor: result.refund.amountMinor,
    status: result.refund.status,
    liveCharges: isLiveChargesAllowed(),
  });
}
