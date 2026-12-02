import type { Metadata } from "next";
import { Button, EmptyState, Input } from "@growexa/ui";
import { PageHeader } from "@/components/crm/page-header";
import { SectionPanel } from "@/components/crm/section-panel";
import { GatedPanel } from "@/components/gated-panel";
import { StudioShell } from "@/components/studio/studio-chrome";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { grantPilotCreditsAction } from "@/lib/studio/studio-actions";
import { getCreditSnapshot, getUsageMonitor } from "@/lib/studio/studio-data";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "AI Studio usage" };

export default async function StudioUsagePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const workspace = await requireDashboardWorkspace("/app/creator/studio/usage");
  if (!isFeatureEnabled("aiStudioLive")) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Usage & limits"
          description="Token usage and estimated cost for AI Studio."
        />
        <GatedPanel
          title="AI Studio unavailable"
          description="Usage monitor stays unavailable until AI Studio is enabled for this environment."
        />
      </div>
    );
  }

  const params = await searchParams;
  const error = typeof params.error === "string" ? params.error : null;
  const granted = typeof params.granted === "string";
  const snapshot = await getCreditSnapshot(workspace.active.organizationId);
  const usage = await getUsageMonitor(workspace.active.organizationId);
  const canGrant =
    workspace.active.role === "owner" || workspace.active.role === "admin";

  return (
    <StudioShell
      title="Usage & limits"
      description="Token usage and estimated cost only — not billed invoices. Caps appear when configured."
      snapshot={snapshot}
      current="usage"
      error={error}
    >
      {granted ? (
        <p className="text-sm text-success" role="status">
          Pilot credits granted.
        </p>
      ) : null}

      {!usage.available ? (
        <EmptyState
          title="Usage backend unavailable"
          description="Configure the database and apply migrations to track AI usage events."
        />
      ) : (
        <div className="space-y-4">
          <SectionPanel title="This month">
            <dl className="divide-y divide-border text-sm">
              <div className="flex flex-wrap justify-between gap-2 py-2 first:pt-0">
                <dt className="text-ink-muted">Window (UTC)</dt>
                <dd className="text-ink">
                  {usage.snapshot.windowStart.slice(0, 10)} →{" "}
                  {usage.snapshot.windowEnd.slice(0, 10)}
                </dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2 py-2">
                <dt className="text-ink-muted">Tokens</dt>
                <dd className="text-ink">
                  {usage.snapshot.totalInputTokens} in / {usage.snapshot.totalOutputTokens} out
                </dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2 py-2">
                <dt className="text-ink-muted">Estimated cost</dt>
                <dd className="text-ink">
                  ${usage.snapshot.estimatedTotal.totalUsd.toFixed(4)} USD (
                  {usage.snapshot.billingKind.replaceAll("_", " ")})
                </dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2 py-2">
                <dt className="text-ink-muted">Rate card</dt>
                <dd className="text-ink-muted">
                  effective {usage.snapshot.estimatedTotal.rateCard.effectiveFrom} ·{" "}
                  {usage.snapshot.estimatedTotal.rateCard.sourceLabel}
                </dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2 py-2">
                <dt className="text-ink-muted">Token cap</dt>
                <dd className="text-ink">
                  {usage.snapshot.tokenCap != null
                    ? `${usage.snapshot.tokenCap}${usage.snapshot.tokenCapExceeded ? " — exceeded" : ""}`
                    : "Not configured"}
                </dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2 py-2 last:pb-0">
                <dt className="text-ink-muted">Spend alert</dt>
                <dd className="text-ink">
                  {usage.snapshot.spendAlertUsd != null
                    ? `$${usage.snapshot.spendAlertUsd.toFixed(2)}${usage.snapshot.spendAlertTriggered ? " — threshold reached" : ""}`
                    : "Not configured"}
                </dd>
              </div>
            </dl>
          </SectionPanel>

          <SectionPanel title="By tool">
            <ul className="divide-y divide-border text-sm">
              {Object.entries(usage.snapshot.byTool).length === 0 ? (
                <li className="py-2 text-ink-muted first:pt-0">No studio usage events this month.</li>
              ) : (
                Object.entries(usage.snapshot.byTool).map(([feature, row]) => (
                  <li
                    key={feature}
                    className="flex flex-wrap justify-between gap-2 py-2 first:pt-0 last:pb-0"
                  >
                    <span className="text-ink">{feature}</span>
                    <span className="text-ink-muted">
                      {row.inputTokens}/{row.outputTokens} tok · est $
                      {row.estimated.totalUsd.toFixed(4)}
                    </span>
                  </li>
                ))
              )}
            </ul>
          </SectionPanel>
        </div>
      )}

      {canGrant ? (
        <SectionPanel title="Pilot credits" description="Owner/admin grant only.">
          <form action={grantPilotCreditsAction} className="flex max-w-md flex-wrap items-end gap-2">
            <label className="grid gap-1 text-sm">
              <span className="text-ink-muted">Amount</span>
              <Input name="amount" type="number" min={1} max={500} defaultValue={25} required />
            </label>
            <Button type="submit" size="sm">
              Grant
            </Button>
          </form>
        </SectionPanel>
      ) : null}
    </StudioShell>
  );
}
