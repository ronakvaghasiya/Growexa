import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Button } from "@growexa/ui";
import { ConnectedAccountsClient } from "@/components/connected-accounts-client";
import { PageHeader } from "@/components/crm/page-header";
import { SectionPanel } from "@/components/crm/section-panel";
import { SettingsSubnav } from "@/components/settings-subnav";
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
    <div className="space-y-6">
      <PageHeader
        title="Connected accounts"
        description="Integration status only. Unavailable OAuth providers stay gated; disconnect requires confirmation. Tokens are never displayed."
        actions={
          <Link href="/app/settings/integrations">
            <Button variant="outline" size="sm">
              Provider checklist
            </Button>
          </Link>
        }
      />
      <SettingsSubnav current="connected-accounts" />

      <SectionPanel title="Meta / Instagram">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <Badge variant={gates.reviewApproved ? "success" : "warning"}>
            App Review: {gates.reviewApproved ? "approved" : "pending approval"}
          </Badge>
          <Badge variant={gates.liveSendAllowed ? "success" : "muted"}>
            {gates.liveSendAllowed ? "Live" : "Not live"}
          </Badge>
        </div>
        {ig.accounts.length === 0 ? (
          <div className="flex flex-wrap items-center gap-3 border-t border-border pt-3">
            <div>
              <p className="font-medium text-ink">Not connected</p>
              <p className="text-sm text-ink-muted">
                No fake connected state. OAuth requires Meta credentials and App Review approval.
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
          <ul className="divide-y divide-border border-t border-border">
            {ig.accounts.map((a) => (
              <li
                key={a.igUserId}
                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-3"
              >
                <div>
                  <p className="font-medium text-ink">{a.username || a.igUserId}</p>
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
      </SectionPanel>

      <SectionPanel title="Other providers">
        <ConnectedAccountsClient providers={providers.filter((p) => p.id !== "meta")} />
      </SectionPanel>
    </div>
  );
}
