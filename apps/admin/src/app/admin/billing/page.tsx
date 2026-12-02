import { evaluateBillingGates } from "@growexa/billing/gates";
import { requireAdminSession } from "@/lib/session";
import { GatedPanel, PageHeader } from "@/components/gated-panel";
import { isAdminFeatureEnabled } from "@/lib/feature-flags";

export default async function Page() {
  await requireAdminSession("admin:billing:read");
  const gates = evaluateBillingGates();
  const live = isAdminFeatureEnabled("billingLive") && gates.liveChargesAllowed;

  return (
    <div>
      <PageHeader
        title="Billing"
        description="Privileged surface — schema shipped; live charges stay gated until provider keys + price approval."
      />
      <GatedPanel
        title={live ? "Billing live" : "Billing unavailable"}
        description={
          live
            ? "Live billing flag and provider gates are on."
            : `Fail-closed: razorpay=${gates.razorpayConfigured}, pricesApproved=${gates.pricesApproved}, paymentsLive=${gates.paymentsLive}. No fabricated metrics or charges.`
        }
        badge={live ? "Live" : "Deferred"}
      />
    </div>
  );
}
