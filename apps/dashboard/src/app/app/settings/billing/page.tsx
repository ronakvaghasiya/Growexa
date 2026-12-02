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
          title="No billing history yet"
          description={
            gates.webhookSecretConfigured
              ? "Webhook verification is configured, but no reconciled invoices are available for this tenant."
              : "History appears after verified payments. Provider reconciliation is not configured for live charges."
          }
          action={
            <div className="flex flex-wrap items-center gap-3">
              <Badge variant="muted">Secure</Badge>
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
