import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Button, EmptyState } from "@growexa/ui";
import { evaluateBillingGates } from "@growexa/billing/gates";
import { listActivePlans } from "@growexa/billing/plans";
import { PageHeader } from "@/components/crm/page-header";
import { SectionPanel } from "@/components/crm/section-panel";
import { SettingsSubnav } from "@/components/settings-subnav";
import { recordSubscriptionIntentAction } from "@/lib/billing/subscription-intent";
import { getSubscriptionSnapshot } from "@/lib/entitlements";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Subscription" };

export default async function SubscriptionPage() {
  const workspace = await requireDashboardWorkspace("/app/settings/subscription");
  const snap = await getSubscriptionSnapshot(workspace.active.organizationId);
  const gates = evaluateBillingGates();
  const plans = listActivePlans();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Subscription"
        description="Plan and usage from the entitlement service only — never invented status. Live checkout stays unavailable until a payments provider and price approval are in place."
        actions={
          <Link href="/app/settings/integrations">
            <Button variant="outline" size="sm">
              Provider checklist
            </Button>
          </Link>
        }
      />
      <SettingsSubnav current="subscription" />

      {!snap.available ? (
        <EmptyState
          title="Billing not connected"
          description={
            gates.razorpayConfigured
              ? "A payments provider is configured, but live charges and list prices remain pending approval. No live charges."
              : "Subscription status is unavailable until billing is configured. No pilot plan or GMV is invented here."
          }
          action={
            <div className="flex flex-wrap items-center gap-3">
              <Badge variant={gates.liveChargesAllowed ? "success" : "warning"}>
                {gates.liveChargesAllowed ? "Live" : "Not live"}
              </Badge>
              <Button type="button" variant="outline" size="sm" disabled>
                Manage billing
              </Button>
              <Link className="text-sm underline text-ink" href="/app/settings/billing">
                Payment history
              </Link>
            </div>
          }
        />
      ) : (
        <SectionPanel title="Current plan">
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-ink-muted">Plan</dt>
              <dd className="font-medium text-ink">{snap.planName}</dd>
            </div>
            <div>
              <dt className="text-ink-muted">Status</dt>
              <dd className="font-medium text-ink">{snap.status}</dd>
            </div>
            <div>
              <dt className="text-ink-muted">Usage</dt>
              <dd className="font-medium text-ink">{snap.usageLabel ?? "—"}</dd>
            </div>
            <Button type="button" disabled={!snap.billingActionsEnabled}>
              Manage billing
            </Button>
          </dl>
        </SectionPanel>
      )}

      <SectionPanel
        title="Plans"
        description='Draft catalog for schema/tests only. Published amounts stay "On inquiry" until prices_approved and billingLive.'
      >
        <ul className="space-y-0 text-sm">
          {plans.map((plan) => (
            <li
              key={plan.id}
              className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border py-2 last:border-b-0"
            >
              <span className="font-medium text-ink">
                {plan.name} · {plan.interval}
              </span>
              <span className="text-ink-muted">
                {plan.pricesApproved
                  ? gates.liveChargesAllowed
                    ? "Approved"
                    : "prices_approved · checkout not live"
                  : "Draft · On inquiry"}
              </span>
            </li>
          ))}
        </ul>
        <p className="text-xs text-ink-muted">
          No Razorpay charge from this page. Live checkout stays unavailable until a payments
          provider, price approval, and billingLive are in place.
        </p>
        <form action={recordSubscriptionIntentAction} className="mt-4">
          <input type="hidden" name="plan_code" value="inquiry" />
          <Button type="submit" variant="outline" size="sm">
            Record plan interest
          </Button>
          <p className="mt-2 text-xs text-ink-muted">
            Logs a subscription-intent analytics event only — no charge, no Razorpay checkout, no
            billingLive flip.
          </p>
        </form>
      </SectionPanel>
    </div>
  );
}
