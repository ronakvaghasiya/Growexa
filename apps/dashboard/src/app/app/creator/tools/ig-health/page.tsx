import type { Metadata } from "next";
import { Badge, EmptyState, Stack } from "@growexa/ui";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { buildIgHealthReport } from "@/lib/creator-tools/ig-health";
import { createDashboardSupabase, dashboardSupabaseReady } from "@/lib/supabase";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Instagram health" };

export default async function IgHealthPage() {
  const workspace = await requireDashboardWorkspace("/app/creator/tools/ig-health");
  const toolsLive = isFeatureEnabled("creatorToolsLive");
  const igLive = isFeatureEnabled("instagramAutomationLive");

  let accounts: Array<{
    ig_user_id: string;
    username: string | null;
    status: string;
    scopes: string[] | null;
    token_expires_at: string | null;
  }> = [];
  let events: Array<{ outcome: string; created_at: string }> = [];

  if (toolsLive && igLive && dashboardSupabaseReady()) {
    const supabase = await createDashboardSupabase();
    const orgId = workspace.active.organizationId;
    const [{ data: acc }, { data: ev }] = await Promise.all([
      supabase
        .from("ig_accounts")
        .select("ig_user_id, username, status, scopes, token_expires_at")
        .eq("organization_id", orgId)
        .limit(20),
      supabase
        .from("ig_automation_events")
        .select("outcome, created_at")
        .eq("organization_id", orgId)
        .order("created_at", { ascending: false })
        .limit(200),
    ]);
    accounts = (acc ?? []) as typeof accounts;
    events = (ev ?? []) as typeof events;
  }

  const report = buildIgHealthReport({
    accounts: accounts.map((a) => ({
      igUserId: a.ig_user_id,
      username: a.username,
      status: a.status,
      scopes: a.scopes ?? [],
      tokenExpiresAt: a.token_expires_at,
    })),
    events: events.map((e) => ({ outcome: e.outcome, createdAt: e.created_at })),
  });

  return (
    <Stack className="gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Instagram health report</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Local scaffolding from connected account rows and automation events. Follower metrics are
          never invented — Meta Insights stay gated until App Review.
        </p>
      </div>

      {!toolsLive ? (
        <EmptyState
          title="Creator tools unavailable"
          description="Enable creatorToolsLive for this report."
          action={<Badge variant="warning">Unavailable</Badge>}
        />
      ) : !igLive ? (
        <EmptyState
          title="Instagram automation scaffolding off"
          description="instagramAutomationLive is off — no invented IG health scores."
          action={<Badge variant="warning">Gated</Badge>}
        />
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2">
            <Badge variant={report.connected ? "success" : "warning"}>
              {report.connected ? "Account row present" : "No connected IG account"}
            </Badge>
            <Badge variant="muted">Followers: not available</Badge>
            <Badge variant="muted">marketplaceLive off</Badge>
          </div>

          {report.accounts.length === 0 ? (
            <EmptyState
              title="No Instagram accounts"
              description="Honest empty — connect IG under Settings when Meta credentials + App Review allow it. Zero accounts ≠ fabricated health score."
              action={<Badge variant="warning">Empty</Badge>}
            />
          ) : (
            <ul className="divide-y divide-edge rounded-lg border border-edge">
              {report.accounts.map((a) => (
                <li key={a.igUserId} className="space-y-1 px-4 py-3 text-sm">
                  <p className="font-medium">@{a.username || a.igUserId}</p>
                  <p className="text-ink-muted">
                    Status {a.status} · scopes {a.scopes.join(", ") || "none"}
                  </p>
                  {a.tokenExpiresAt ? (
                    <p className="text-xs text-ink-muted">Token expires {a.tokenExpiresAt}</p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}

          <section className="space-y-2">
            <h2 className="font-display text-lg font-semibold">Automation events</h2>
            <p className="text-sm text-ink-muted">
              Local event count: {report.automation.total}
              {report.automation.lastAt ? ` · last ${report.automation.lastAt}` : ""}
            </p>
            {report.automation.total === 0 ? (
              <p className="text-sm text-ink-muted">No automation events yet — empty is honest.</p>
            ) : (
              <ul className="text-sm text-ink-muted">
                {Object.entries(report.automation.byOutcome).map(([k, v]) => (
                  <li key={k}>
                    {k}: {v}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="space-y-2 rounded-lg border border-edge p-4">
            <h2 className="text-sm font-medium">Honesty</h2>
            <ul className="space-y-1 text-sm text-ink-muted">
              {report.honesty.map((line) => (
                <li key={line}>· {line}</li>
              ))}
            </ul>
            <p className="text-xs text-ink-muted">Generated {report.generatedAt}</p>
          </section>
        </div>
      )}
    </Stack>
  );
}
