import type { Metadata } from "next";
import { Button, EmptyState, Input } from "@growexa/ui";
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
    return <EmptyState title="AI Studio gated" description="Usage monitor unavailable." />;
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
      description="Token usage and estimated cost only — not billed invoices. Rates come from dated env config (see COST_MODEL anchors)."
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
          description="Configure Supabase and apply migrations to track AI usage events."
        />
      ) : (
        <div className="space-y-4 text-sm">
          <p>
            Window: {usage.snapshot.windowStart.slice(0, 10)} →{" "}
            {usage.snapshot.windowEnd.slice(0, 10)} (UTC)
          </p>
          <p>
            Tokens: {usage.snapshot.totalInputTokens} in / {usage.snapshot.totalOutputTokens} out
          </p>
          <p>
            Estimated cost: ${usage.snapshot.estimatedTotal.totalUsd.toFixed(4)} USD (
            {usage.snapshot.billingKind.replaceAll("_", " ")})
          </p>
          <p className="text-ink-muted">
            Rate card effective {usage.snapshot.estimatedTotal.rateCard.effectiveFrom} · source{" "}
            {usage.snapshot.estimatedTotal.rateCard.sourceLabel}
          </p>
          {usage.snapshot.tokenCap != null ? (
            <p>
              Token cap: {usage.snapshot.tokenCap}
              {usage.snapshot.tokenCapExceeded ? " — exceeded" : ""}
            </p>
          ) : (
            <p className="text-ink-muted">No GROWEXA_AI_MONTHLY_TOKEN_CAP configured.</p>
          )}
          {usage.snapshot.spendAlertUsd != null ? (
            <p>
              Spend alert at ${usage.snapshot.spendAlertUsd.toFixed(2)}
              {usage.snapshot.spendAlertTriggered ? " — threshold reached" : ""}
            </p>
          ) : (
            <p className="text-ink-muted">No GROWEXA_AI_SPEND_ALERT_USD configured.</p>
          )}

          <div>
            <h2 className="mb-2 font-display text-lg font-semibold">By tool</h2>
            <ul className="divide-y divide-border border-y border-border">
              {Object.entries(usage.snapshot.byTool).length === 0 ? (
                <li className="py-3 text-ink-muted">No studio usage events this month.</li>
              ) : (
                Object.entries(usage.snapshot.byTool).map(([feature, row]) => (
                  <li key={feature} className="flex flex-wrap justify-between gap-2 py-3">
                    <span>{feature}</span>
                    <span className="text-ink-muted">
                      {row.inputTokens}/{row.outputTokens} tok · est $
                      {row.estimated.totalUsd.toFixed(4)}
                    </span>
                  </li>
                ))
              )}
            </ul>
          </div>
        </div>
      )}

      {canGrant ? (
        <form action={grantPilotCreditsAction} className="flex max-w-md flex-wrap items-end gap-2">
          <label className="grid gap-1 text-sm">
            <span className="text-ink-muted">Grant pilot credits (owner/admin)</span>
            <Input name="amount" type="number" min={1} max={500} defaultValue={25} required />
          </label>
          <Button type="submit" size="sm">
            Grant
          </Button>
        </form>
      ) : null}
    </StudioShell>
  );
}
