import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Button, Stack } from "@growexa/ui";
import { ConnectedAccountsClient } from "@/components/connected-accounts-client";
import { listConnectedAccountProviders } from "@/lib/connected-accounts";
import { evaluateMetaGates } from "@/lib/instagram/gates";
import { disconnectIgAccountAction } from "@/lib/instagram/ig-actions";
import { loadIgConnectionSummary } from "@/lib/instagram/ig-data";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Connected accounts" };

export default async function ConnectedAccountsPage() {
  const workspace = await requireDashboardWorkspace("/app/settings/connected-accounts");
  const providers = listConnectedAccountProviders();
  const gates = evaluateMetaGates();
  const ig = await loadIgConnectionSummary(workspace.active.organizationId);
  const connectable = gates.appConfigured && gates.encryptionConfigured && gates.reviewApproved;

  return (
    <Stack className="gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Connected accounts</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Integration status only. Unavailable OAuth providers stay gated; disconnect requires
          confirmation. Tokens are never displayed.
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold">Meta / Instagram</h2>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <Badge variant={gates.reviewApproved ? "success" : "warning"}>
            App Review: {gates.reviewApproved ? "approved" : "pending"}
          </Badge>
          <Badge variant="muted">
            {gates.liveSendAllowed ? "Live send allowed" : "Live send gated"}
          </Badge>
        </div>
        {ig.accounts.length === 0 ? (
          <div className="flex flex-wrap items-center gap-3 border-y border-border py-4">
            <div>
              <p className="font-medium">Not connected</p>
              <p className="text-sm text-ink-muted">
                No fake connected state. OAuth requires Meta credentials + App Review approval flag.
              </p>
            </div>
            {connectable ? (
              <Link href="/api/instagram/oauth/start">
                <Button size="sm">Connect</Button>
              </Link>
            ) : (
              <Button size="sm" disabled>
                Connect
              </Button>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-border border-y border-border">
            {ig.accounts.map((a) => (
              <li key={a.igUserId} className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div>
                  <p className="font-medium">{a.username || a.igUserId}</p>
                  <p className="text-sm text-ink-muted">Status: {a.status}</p>
                </div>
                <form action={disconnectIgAccountAction} className="flex items-center gap-2">
                  <input type="hidden" name="ig_user_id" value={a.igUserId} />
                  <Badge variant={a.status === "connected" ? "success" : "muted"}>{a.status}</Badge>
                  <Button type="submit" size="sm" variant="danger">
                    Disconnect
                  </Button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ConnectedAccountsClient providers={providers.filter((p) => p.id !== "meta")} />
    </Stack>
  );
}
