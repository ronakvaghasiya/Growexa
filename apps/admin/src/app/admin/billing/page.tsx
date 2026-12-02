import { evaluateBillingGates } from "@growexa/billing/gates";
import { requireAdminSession } from "@/lib/session";
import { GatedPanel, PageHeader } from "@/components/gated-panel";
import { isAdminFeatureEnabled } from "@/lib/feature-flags";

export default async function Page() {
  await requireAdminSession("admin:billing:read");
  const gates = evaluateBillingGates();
  const live = isAdminFeatureEnabled("billingLive") && gates.liveChargesAllowed;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Billing"
        description="Privileged surface — schema shipped; live charges stay gated until provider keys + price approval."
      />
      <GatedPanel
        title={live ? "Billing live" : "Billing unavailable"}
        description={
          live
            ? "Provider and price gates are cleared for this environment."
            : "Billing stays unavailable until a payments provider and price approval are in place. No fabricated metrics or charges."
        }
        badge={live ? "Live" : "Unavailable"}
      />
    </div>
  );
}
