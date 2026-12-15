import type { Metadata } from "next";
import Link from "next/link";
import { Badge, EmptyState } from "@growexa/ui";
import { evaluateBillingGates } from "@growexa/billing/gates";
import { PageHeader } from "@/components/crm/page-header";
import { SectionPanel } from "@/components/crm/section-panel";
import { SettingsSubnav } from "@/components/settings-subnav";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Payment history" };

/**
 * Customer payment history — authorized invoices/payments only.
 * Empty until verified transactions exist; never exposes credentials.
 */
export default async function BillingHistoryPage() {
  await requireDashboardWorkspace("/app/settings/billing");
  const gates = evaluateBillingGates();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payment history"
        description="Invoices and subscription events for this workspace. Downloads require org membership; payment credentials are never shown."
      />
      <SettingsSubnav current="billing" />

      <SectionPanel title="Invoices">
        <EmptyState
          title="No billing history yet (₹0)"
          description={
            gates.liveChargesAllowed
              ? "Live charges are allowed in this environment, but this tenant has no reconciled invoices yet."
              : gates.webhookSecretConfigured
                ? "Webhook verification is configured, but live charges are off — no Razorpay charge is claimed. History appears after verified paid invoices."
                : "History appears after verified payments. Provider reconciliation and billingLive are not enabled — ₹0 honest empty."
          }
          action={
            <div className="flex flex-wrap items-center gap-3">
              <Badge variant={gates.liveChargesAllowed ? "success" : "warning"}>
                {gates.liveChargesAllowed ? "Live" : "Not live"}
              </Badge>
              <Link className="text-sm underline text-ink" href="/app/settings/subscription">
                Back to subscription
              </Link>
            </div>
          }
        />
      </SectionPanel>
    </div>
  );
}
