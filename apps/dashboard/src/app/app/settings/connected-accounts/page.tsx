import type { Metadata } from "next";
import { Stack } from "@growexa/ui";
import { ConnectedAccountsClient } from "@/components/connected-accounts-client";
import { listConnectedAccountProviders } from "@/lib/connected-accounts";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Connected accounts" };

export default async function ConnectedAccountsPage() {
  await requireDashboardWorkspace("/app/settings/connected-accounts");
  const providers = listConnectedAccountProviders();

  return (
    <Stack className="gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Connected accounts</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Integration status only. Unavailable OAuth providers stay gated; disconnect requires confirmation.
        </p>
      </div>
      <ConnectedAccountsClient providers={providers} />
    </Stack>
  );
}
