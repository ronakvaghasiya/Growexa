import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Button, EmptyState, Stack } from "@growexa/ui";
import { evaluateBillingGates } from "@growexa/billing/gates";
import { listActivePlans } from "@growexa/billing/plans";
import { getSubscriptionSnapshot } from "@/lib/entitlements";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Subscription" };

export default async function SubscriptionPage() {
  const workspace = await requireDashboardWorkspace("/app/settings/subscription");
  const snap = await getSubscriptionSnapshot(workspace.active.organizationId);
  const gates = evaluateBillingGates();
  const plans = listActivePlans();

  return (
    <Stack className="gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Subscription</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Plan and usage from the entitlement service only — never invented status. Live checkout
          stays gated until Razorpay keys and founder+CA price approval.
        </p>
      </div>

      {!snap.available ? (
        <EmptyState
          title="Billing not connected"
          description={
            gates.razorpayConfigured
              ? "Provider keys detected in sandbox mode, but billingLive is off and list prices remain unapproved. No live charges."
              : "Subscription status is unavailable until billing is configured. No pilot plan is invented here."
          }
          action={
            <div className="flex flex-wrap items-center gap-3">
              <Badge variant="muted">
                {gates.liveChargesAllowed ? "Live ready" : "Unavailable"}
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
      )}

      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold">Plans</h2>
        <p className="text-sm text-ink-muted">
          Draft catalog for schema/tests only. Published amounts stay &quot;On inquiry&quot; until
          GROWEXA_PRICES_APPROVED.
        </p>
        <ul className="space-y-2 text-sm">
          {plans.map((plan) => (
            <li key={plan.id} className="flex flex-wrap items-baseline justify-between gap-2 border-b border-ink/10 py-2">
              <span className="font-medium text-ink">
                {plan.name} · {plan.interval}
              </span>
              <span className="text-ink-muted">
                {plan.pricesApproved ? "Approved price pending UI" : "On inquiry"}
              </span>
            </li>
          ))}
        </ul>
        <p className="text-xs text-ink-muted">
          Gates: razorpay={String(gates.razorpayConfigured)} · pricesApproved=
          {String(gates.pricesApproved)} · liveCharges={String(gates.liveChargesAllowed)}
        </p>
      </section>
    </Stack>
  );
}
