import type { Metadata } from "next";
import Link from "next/link";
import { Button, EmptyState, Stack } from "@growexa/ui";
import { OverviewSection } from "@/components/gated-panel";
import { ModuleStatusStrip } from "@/components/module-status";
import { EntryLink, MetricEmpty } from "@/components/overview-cards";
import { PageHeader } from "@/components/crm/page-header";
import { getLeadStatusCounts } from "@/lib/leads-summary";
import { requireDashboardWorkspace } from "@/lib/workspace";
import { isFeatureEnabled } from "@/lib/feature-flags";

export const metadata: Metadata = { title: "Overview" };

export default async function AppHomePage() {
  const workspace = await requireDashboardWorkspace("/app");
  const org = workspace.active.organization;
  const counts = await getLeadStatusCounts(org.id);
  const crmLive = isFeatureEnabled("leadCrmLive");
  const agencyLive = isFeatureEnabled("agencyClientsLive");
  const analyticsLive = isFeatureEnabled("analyticsLive");

  if (org.orgType === "agency") {
    return (
      <Stack className="gap-8">
        <PageHeader
          title="Agency overview"
          description={`Client workspaces and CRM shortcuts for ${org.name}. Tenant-scoped only.`}
        />

        <ModuleStatusStrip
          items={[
            { id: "crm", label: "Lead CRM", available: crmLive },
            { id: "clients", label: "Clients", available: agencyLive },
            { id: "analytics", label: "Analytics", available: analyticsLive },
            {
              id: "billing",
              label: "Billing",
              available: isFeatureEnabled("billingLive"),
              detail: "Live charges stay off until Razorpay + price approval",
            },
          ]}
        />

        <OverviewSection
          title="Client workspaces"
          description="Authorized client workspaces only — no cross-tenant aggregation."
        >
          {agencyLive ? (
            <EmptyState
              title="No linked clients yet"
              description="Explicit agency↔client links appear here once authorized. Empty workspaces stay empty — open Clients to review status."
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
              description="Multi-client workspaces stay unavailable until enabled for this environment. Nothing is fabricated here."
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

        <OverviewSection title="CRM activity" description="Real stage counts only when leads exist.">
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
            <MetricEmpty label="No CRM activity yet" />
          )}
        </OverviewSection>

        <OverviewSection title="Shortcuts">
          <div className="divide-y divide-border border-y border-border">
            <EntryLink
              href="/app/agency/dashboard"
              title="Multi-client dashboard"
              description="Authorized client aggregates for this agency."
              locked={!agencyLive}
            />
            <EntryLink
              href="/app/leads"
              title="Leads"
              description="Client lead list for this workspace."
              locked={!crmLive}
            />
            <EntryLink
              href="/app/reports"
              title="Reports"
              description="Basic counts when CRM data exists."
              locked={!analyticsLive}
            />
            <EntryLink
              href="/app/clients"
              title="Clients"
              description="Link and manage authorized client workspaces."
              locked={!agencyLive}
            />
          </div>
        </OverviewSection>
      </Stack>
    );
  }

  return (
    <Stack className="gap-8">
      <PageHeader
        title="Business overview"
        description={`Lead pipeline and follow-ups for ${org.name}. Counts stay empty until real leads exist.`}
      />

      <ModuleStatusStrip
        items={[
          { id: "crm", label: "Lead CRM", available: crmLive },
          { id: "analytics", label: "Analytics", available: analyticsLive },
          {
            id: "automation",
            label: "Meta messaging",
            available: false,
            detail: "Instagram / WhatsApp live send requires Meta App Review",
          },
          {
            id: "billing",
            label: "Billing",
            available: isFeatureEnabled("billingLive"),
          },
        ]}
      />

      <OverviewSection
        title="Lead pipeline"
        description="Authorized lead data only — no invented metrics."
      >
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
            description="Create or import leads to start. Counts stay at zero until real rows exist."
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
            description="Lead ingest and messaging tools. Live Meta send stays unavailable until provider approval."
            locked={!crmLive}
          />
          <EntryLink
            href="/app/pipeline"
            title="Pipeline board"
            description="Stage board for leads in this workspace."
            locked={!crmLive}
          />
        </div>
      </OverviewSection>
    </Stack>
  );
}
