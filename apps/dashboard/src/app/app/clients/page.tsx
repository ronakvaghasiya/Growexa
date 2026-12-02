import type { Metadata } from "next";
import Link from "next/link";
import { Button, EmptyState } from "@growexa/ui";
import { PageHeader } from "@/components/crm/page-header";
import { SectionPanel } from "@/components/crm/section-panel";
import { requireDashboardWorkspace } from "@/lib/workspace";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { loadAgencyClientLinks } from "@/lib/agency/data";
import { GatedPanel } from "@/components/gated-panel";

export const metadata: Metadata = { title: "Clients" };

export default async function ClientsPage() {
  const workspace = await requireDashboardWorkspace("/app/clients");
  const live = isFeatureEnabled("agencyClientsLive");

  if (!live) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Clients"
          description="Explicit authorized client workspaces only — no cross-tenant access."
        />
        <GatedPanel
          title="Client workspaces unavailable"
          description="Agency client management stays unavailable until multi-client workspaces are enabled."
        />
      </div>
    );
  }

  const { available, links } = await loadAgencyClientLinks(workspace.active.organizationId);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Clients"
        description="Explicit authorized client workspaces only — no cross-tenant access."
        actions={
          <Link href="/app/agency/settings">
            <Button variant="outline" size="sm">
              Agency settings
            </Button>
          </Link>
        }
      />

      {!available ? (
        <EmptyState
          title="Client data unavailable"
          description="Database is not configured. Client links fail closed — nothing is fabricated."
        />
      ) : links.length === 0 ? (
        <SectionPanel title="Linked clients">
          <EmptyState
            title="No linked clients yet"
            description="Explicit agency↔client links appear after ops authorization. Seed starts empty — Lead CRM on a business workspace does not invent clients or GMV."
            action={
              <Link href="/app/agency/settings">
                <Button size="sm" variant="outline">
                  Agency settings
                </Button>
              </Link>
            }
          />
        </SectionPanel>
      ) : (
        <SectionPanel title="Linked clients">
          <ul className="divide-y divide-border">
            {links.map((link) => (
              <li
                key={link.id}
                className="flex items-center justify-between px-0 py-1.5 text-sm first:pt-0 last:pb-0"
              >
                <div>
                  <div className="font-medium text-ink">
                    {link.displayName ?? "Client workspace"}
                  </div>
                  <div className="font-mono text-xs text-ink-muted">{link.clientOrganizationId}</div>
                </div>
                <span className="text-xs uppercase tracking-wide text-ink-muted">{link.status}</span>
              </li>
            ))}
          </ul>
        </SectionPanel>
      )}
    </div>
  );
}
