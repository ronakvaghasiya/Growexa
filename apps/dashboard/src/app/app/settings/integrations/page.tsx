import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Button } from "@growexa/ui";
import { PageHeader } from "@/components/crm/page-header";
import { ProviderApprovalsPanel } from "@/components/provider-approvals-panel";
import { SettingsSubnav } from "@/components/settings-subnav";
import {
  countProviderStates,
  listProviderApprovals,
  providerStateLabel,
} from "@/lib/provider-approvals";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Integrations" };

export default async function IntegrationsSettingsPage() {
  await requireDashboardWorkspace("/app/settings/integrations");
  const rows = listProviderApprovals();
  const counts = countProviderStates(rows);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Integrations"
        description="Provider and module gates for this environment. Pending approval and not-live states are intentional until founder and provider evidence clear."
        actions={
          <div className="flex flex-wrap gap-2">
            <Badge variant="muted">{counts.notLive} not live</Badge>
            <Badge variant="warning">{counts.pending} pending</Badge>
            <Badge variant={counts.live > 0 ? "success" : "muted"}>
              {counts.live} live
            </Badge>
          </div>
        }
      />
      <SettingsSubnav current="integrations" />

      <ProviderApprovalsPanel rows={rows} />

      <div className="flex flex-wrap gap-3 text-sm">
        <Link href="/app/settings/connected-accounts">
          <Button variant="outline" size="sm">
            Connected accounts
          </Button>
        </Link>
        <Link href="/app/settings/subscription">
          <Button variant="outline" size="sm">
            Subscription
          </Button>
        </Link>
        <p className="self-center text-ink-muted">
          Overall:{" "}
          {counts.live === rows.length
            ? providerStateLabel("live")
            : counts.pending > 0
              ? providerStateLabel("pending_approval")
              : providerStateLabel("not_live")}
        </p>
      </div>
    </div>
  );
}
