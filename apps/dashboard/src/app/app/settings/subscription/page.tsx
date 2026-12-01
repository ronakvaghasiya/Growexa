import type { Metadata } from "next";
import { Badge, Button, EmptyState, Stack } from "@growexa/ui";
import { getSubscriptionSnapshot } from "@/lib/entitlements";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Subscription" };

export default async function SubscriptionPage() {
  const workspace = await requireDashboardWorkspace("/app/settings/subscription");
  const snap = await getSubscriptionSnapshot(workspace.active.organizationId);

  return (
    <Stack className="gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Subscription</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Plan and usage from the entitlement service only — never invented status.
        </p>
      </div>

      {!snap.available ? (
        <EmptyState
          title="Billing not connected"
          description="Subscription status is unavailable until the billing epic and entitlement contract are live. No pilot plan is invented here."
          action={
            <div className="flex flex-wrap items-center gap-3">
              <Badge variant="muted">Unavailable</Badge>
              <Button type="button" variant="outline" size="sm" disabled>
                Manage billing
              </Button>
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
    </Stack>
  );
}
