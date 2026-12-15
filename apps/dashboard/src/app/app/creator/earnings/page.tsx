import type { Metadata } from "next";
import { Badge, EmptyState, Stack } from "@growexa/ui";
import { GatedPanel } from "@/components/gated-panel";
import { getOwnerEarnings } from "@/lib/marketplace";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Creator earnings" };

export default async function CreatorEarningsPage() {
  await requireDashboardWorkspace("/app/creator/earnings");
  const snapshot = getOwnerEarnings();

  return (
    <Stack className="gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Earnings</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Pending vs settled from approved ledger only — no invented balances or internal escrow.
        </p>
      </div>

      {snapshot.gated ? (
        <GatedPanel
          title="Payouts not live"
          description="Settlements stay gated until marketplaceLive + payment provider. Ledger is empty by design — ₹0 honest."
          badge="Not live — pending provider approval"
        />
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="border-y border-border py-4">
          <p className="text-xs uppercase tracking-wide text-ink-muted">Pending</p>
          <p className="mt-1 font-display text-2xl font-semibold">
            ₹{(snapshot.pendingMinor / 100).toFixed(2)}
          </p>
        </div>
        <div className="border-y border-border py-4">
          <p className="text-xs uppercase tracking-wide text-ink-muted">Settled</p>
          <p className="mt-1 font-display text-2xl font-semibold">
            ₹{(snapshot.settledMinor / 100).toFixed(2)}
          </p>
        </div>
      </div>

      {snapshot.ledgerEmpty ? (
        <EmptyState
          title="Ledger empty"
          description="No verified campaign earnings yet. Zeros mean empty — not a fabricated balance."
          action={<Badge variant="warning">Honest empty</Badge>}
        />
      ) : null}
    </Stack>
  );
}
