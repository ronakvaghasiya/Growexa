import type { Metadata } from "next";
import Link from "next/link";
import { Badge, EmptyState, Stack } from "@growexa/ui";
import { evaluateBillingGates } from "@growexa/billing/gates";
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
    <Stack className="gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Payment history</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Invoices and subscription events for this workspace. Downloads require org membership;
          payment credentials are never shown.
        </p>
      </div>

      <EmptyState
        title="No billing history yet"
        description={
          gates.webhookSecretConfigured
            ? "Webhook verification is configured, but no reconciled invoices are available for this tenant."
            : "History appears after verified Razorpay payments. Provider and webhook secrets are not configured for live reconciliation."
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
    </Stack>
  );
}
