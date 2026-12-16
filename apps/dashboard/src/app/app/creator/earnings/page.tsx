import type { Metadata } from "next";
import { Badge, EmptyState, Stack } from "@growexa/ui";
import { ensureWalletAccountAction } from "@/lib/creator-tools/actions";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { getOwnerEarnings } from "@/lib/marketplace";
import { createDashboardSupabase, dashboardSupabaseReady } from "@/lib/supabase";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Creator earnings" };

export default async function CreatorEarningsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const workspace = await requireDashboardWorkspace("/app/creator/earnings");
  const snapshot = getOwnerEarnings();
  const toolsLive = isFeatureEnabled("creatorToolsLive");
  const params = await searchParams;
  const error = typeof params.error === "string" ? params.error : null;
  const walletCreated = params.wallet === "1";

  let walletId: string | null = null;
  let ledgerCount = 0;
  if (toolsLive && dashboardSupabaseReady()) {
    const supabase = await createDashboardSupabase();
    const { data: account } = await supabase
      .from("creator_wallet_accounts")
      .select("id")
      .eq("organization_id", workspace.active.organizationId)
      .maybeSingle();
    walletId = (account as { id?: string } | null)?.id ?? null;
    if (walletId) {
      const { count } = await supabase
        .from("creator_wallet_ledger")
        .select("id", { count: "exact", head: true })
        .eq("organization_id", workspace.active.organizationId);
      ledgerCount = count ?? 0;
    }
  }

  return (
    <Stack className="gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Earnings & wallet</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Pending vs settled from approved ledger only — no invented balances. Wallet schema is
          ready; payouts stay gated until Razorpay + marketplace settlement approval.
        </p>
      </div>

      {snapshot.gated ? (
        <Badge variant="warning">Payouts not live — pending provider approval</Badge>
      ) : (
        <Badge variant="success">Settlement path unlocked</Badge>
      )}

      {error ? (
        <p className="text-sm text-danger" role="alert">
          Could not create wallet ({error}).
        </p>
      ) : null}
      {walletCreated ? (
        <p className="text-sm text-success" role="status">
          Wallet account created.
        </p>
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

      {toolsLive ? (
        <div className="space-y-2 border-y border-border py-4 text-sm">
          <h2 className="font-medium">Wallet account</h2>
          {walletId ? (
            <p className="text-ink-muted">
              Account {walletId.slice(0, 8)}… · ledger entries: {ledgerCount} (₹0 honest when empty)
            </p>
          ) : (
            <form action={ensureWalletAccountAction}>
              <button type="submit" className="rounded-md bg-brand px-4 py-2 text-[#F7F6F2]">
                Create wallet account
              </button>
            </form>
          )}
        </div>
      ) : null}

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
