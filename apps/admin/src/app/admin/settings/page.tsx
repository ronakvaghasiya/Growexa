import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input } from "@growexa/ui";
import { ErrorBanner, PageHeader } from "@/components/gated-panel";
import { ProviderApprovalsPanel } from "@/components/provider-approvals-panel";
import { setFeatureFlagAction } from "@/lib/admin-actions";
import { listFeatureFlags } from "@/lib/admin-data";
import { ADMIN_FEATURE_FLAGS } from "@/lib/feature-flags";
import { countProviderStates, listAdminProviderApprovals } from "@/lib/provider-approvals";
import { requireAdminSession } from "@/lib/session";

export default async function AdminSettingsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminSession("admin:settings:write");
  const sp = await searchParams;
  const error = typeof sp.error === "string" ? sp.error : null;
  const flags = await listFeatureFlags();
  const providerRows = listAdminProviderApprovals();
  const providerCounts = countProviderStates(providerRows);

  return (
    <div className="space-y-6">
      <PageHeader
        title="System settings"
        description="Provider approvals, feature flags, and integration status. No plaintext secrets. Risky toggles require confirmation + email reauth. Changes are versioned and audited."
        actions={
          <div className="flex flex-wrap gap-2">
            <Badge variant="muted">{providerCounts.notLive} not live</Badge>
            <Badge variant="warning">{providerCounts.pending} pending</Badge>
            <Badge variant={providerCounts.live > 0 ? "success" : "muted"}>
              {providerCounts.live} live
            </Badge>
          </div>
        }
      />
      <ErrorBanner code={error} />

      <ProviderApprovalsPanel rows={providerRows} />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">App-level gates (code)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {Object.entries(ADMIN_FEATURE_FLAGS).map(([key, enabled]) => (
            <div key={key} className="flex items-center justify-between gap-3 text-sm">
              <span className="font-mono text-xs">{key}</span>
              <Badge variant={enabled ? "success" : "warning"}>{enabled ? "on" : "off"}</Badge>
            </div>
          ))}
          <p className="text-xs text-ink-muted">
            Code flags ship off for marketplace/finance. Flip only after approvals + backend.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Platform feature flags (DB)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {flags.length === 0 ? (
            <p className="text-sm text-ink-muted">
              No DB flags readable (migration not applied or Supabase unconfigured). Seeded keys include
              marketplace_live, billing_live, finance_live, payments_provider, cms_live.
            </p>
          ) : (
            flags.map((flag) => (
              <form
                key={flag.key}
                action={setFeatureFlagAction}
                className="space-y-3 rounded-md border border-border p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-mono text-sm">{flag.key}</p>
                    <p className="text-xs text-ink-muted">
                      {flag.description ?? "—"} · v{flag.version}
                    </p>
                  </div>
                  <Badge variant={flag.enabled ? "success" : "warning"}>
                    {flag.enabled ? "enabled" : "disabled"}
                  </Badge>
                </div>
                <input type="hidden" name="key" value={flag.key} />
                <input type="hidden" name="enabled" value={flag.enabled ? "false" : "true"} />
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="confirm" />
                  Confirm risky toggle
                </label>
                <label className="block text-sm font-medium" htmlFor={`reauth-${flag.key}`}>
                  Re-enter admin email
                </label>
                <Input id={`reauth-${flag.key}`} name="reauth_email" type="email" required />
                <Button type="submit" variant="secondary" size="sm">
                  {flag.enabled ? "Disable" : "Enable"}
                </Button>
              </form>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
