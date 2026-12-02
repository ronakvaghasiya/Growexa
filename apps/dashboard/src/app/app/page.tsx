import type { Metadata } from "next";
import Link from "next/link";
import { Button, EmptyState, Stack } from "@growexa/ui";
import { OverviewSection } from "@/components/gated-panel";
import { EntryLink, MetricEmpty } from "@/components/overview-cards";
import { getLeadStatusCounts } from "@/lib/leads-summary";
import { requireDashboardWorkspace } from "@/lib/workspace";
import { isFeatureEnabled } from "@/lib/feature-flags";

export const metadata: Metadata = { title: "Overview" };

export default async function AppHomePage() {
  const workspace = await requireDashboardWorkspace("/app");
  const org = workspace.active.organization;
  const counts = await getLeadStatusCounts(org.id);
  const crmLive = isFeatureEnabled("leadCrmLive");

  if (org.orgType === "agency") {
    return (
      <Stack className="gap-8">
        <div>
          <h1 className="font-display text-2xl font-semibold">Agency overview</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Client workspaces and Lead CRM shortcuts for {org.name}. Tenant-scoped only.
          </p>
        </div>

        <OverviewSection
          title="Client workspaces"
          description="Authorized client workspaces only — no cross-tenant aggregation."
        >
          {isFeatureEnabled("agencyClientsLive") ? (
            <EmptyState
              title="No linked clients yet"
              description="Explicit agency↔client links appear here once authorized. Empty seed tenants show nothing fabricated — open Clients to review status."
              action={
                <Link href="/app/clients">
                  <Button variant="outline" size="sm">
                    Open clients
                  </Button>
                </Link>
              }
            />
          ) : (
            <EmptyState
              title="Client workspaces unavailable"
              description="Multi-client workspaces stay gated until enabled for this environment. Nothing is fabricated here."
              action={
                <Link href="/app/clients">
                  <Button variant="outline" size="sm">
                    Open clients
                  </Button>
                </Link>
              }
            />
          )}
        </OverviewSection>

        <OverviewSection title="Campaign / CRM status" description="Real stage counts only when leads exist.">
          {counts.available && counts.total > 0 ? (
            <ul className="grid gap-2 sm:grid-cols-3">
              {Object.entries(counts.byStatus).map(([status, n]) => (
                <li key={status} className="border-b border-border py-2 text-sm">
                  <span className="capitalize text-ink-muted">{status}</span>
                  <span className="ml-2 font-medium text-ink">{n}</span>
                </li>
              ))}
            </ul>
          ) : (
            <MetricEmpty label="No campaign activity" />
          )}
        </OverviewSection>

        <OverviewSection title="Reporting shortcuts">
          <div className="divide-y divide-border border-y border-border">
            <EntryLink
              href="/app/reports"
              title="Reports"
              description="Basic counts for this workspace when CRM data exists."
              locked={!crmLive}
            />
            <EntryLink
              href="/app/leads"
              title="Leads"
              description="Client lead list (CRM epic)."
              locked={!crmLive}
            />
            <EntryLink
              href="/app/clients"
              title="Clients"
              description="Multi-client switcher context."
              locked={!isFeatureEnabled("agencyClientsLive")}
            />
          </div>
        </OverviewSection>
      </Stack>
    );
  }

  // Business (and other org types routed here)
  return (
    <Stack className="gap-8">
      <div>
        <h1 className="font-display text-2xl font-semibold">Business overview</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Lead pipeline and follow-up overview for {org.name}. Paid-pilot path uses real CRM data only — empty until leads exist.
        </p>
      </div>

      <OverviewSection title="Lead pipeline" description="Authorized lead data only — no mock production metrics or invented GMV.">
        {counts.available && counts.total > 0 ? (
          <ul className="grid gap-2 sm:grid-cols-3">
            <li className="border-b border-border py-2 text-sm">
              <span className="text-ink-muted">Total</span>
              <span className="ml-2 font-medium text-ink">{counts.total}</span>
            </li>
            {Object.entries(counts.byStatus).map(([status, n]) => (
              <li key={status} className="border-b border-border py-2 text-sm">
                <span className="capitalize text-ink-muted">{status}</span>
                <span className="ml-2 font-medium text-ink">{n}</span>
              </li>
            ))}
          </ul>
        ) : !counts.available ? (
          <EmptyState
            title="Lead data unavailable"
            description="Database is unconfigured or the query failed. No mock leads are shown."
            action={
              <Link href="/app/leads">
                <Button variant="outline" size="sm">
                  Open leads
                </Button>
              </Link>
            }
          />
        ) : (
          <EmptyState
            title="Lead pipeline empty"
            description="Create or import leads to start the pilot CRM path. Counts stay at zero until real rows exist."
            action={
              <Link href="/app/leads/new">
                <Button size="sm">New lead</Button>
              </Link>
            }
          />
        )}
      </OverviewSection>

      <OverviewSection title="Qualified leads">
        {counts.available && (counts.byStatus.qualified ?? 0) > 0 ? (
          <p className="text-sm text-ink">
            Qualified: <strong>{counts.byStatus.qualified}</strong>
          </p>
        ) : (
          <EmptyState
            title="No qualified leads yet"
            description="Qualified counts stay consistent with CRM once leads are written."
            className="py-6"
          />
        )}
      </OverviewSection>

      <OverviewSection title="Follow-up & automation">
        <div className="divide-y divide-border border-y border-border">
          <EntryLink
            href="/app/follow-ups"
            title="Follow-ups"
            description="Due today / overdue / upcoming — empty until CRM tasks exist."
            locked={!crmLive}
          />
          <EntryLink
            href="/app/automation"
            title="Automation"
            description="Agency-managed / not connected. No fake Instagram connection status."
            locked={!crmLive}
          />
          <EntryLink
            href="/app/pipeline"
            title="Pipeline board"
            description="Stage board/table once Lead CRM lands."
            locked={!crmLive}
          />
        </div>
      </OverviewSection>
    </Stack>
  );
}
