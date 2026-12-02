import type { Metadata } from "next";
import Link from "next/link";
import { Button, EmptyState } from "@growexa/ui";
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
      <div className="space-y-4">
        <h1 className="font-display text-2xl font-semibold">Clients</h1>
        <GatedPanel
          title="Client workspaces gated"
          description="Agency client management stays off until agencyClientsLive."
        />
      </div>
    );
  }

  const { available, links } = await loadAgencyClientLinks(workspace.active.organizationId);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold">Clients</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Explicit authorized client workspaces only — no cross-tenant access.
          </p>
        </div>
        <Link href="/app/agency/settings">
          <Button variant="outline" size="sm">
            Agency settings
          </Button>
        </Link>
      </div>

      {!available ? (
        <EmptyState
          title="Client data unavailable"
          description="Supabase is not configured. Client links fail closed — nothing is fabricated."
        />
      ) : links.length === 0 ? (
        <EmptyState
          title="Add first client to start CRM"
          description="Create an explicit agency↔client link. Only authorized memberships appear in the workspace switcher."
          action={
            <Link href="/app/agency/team">
              <Button size="sm">Manage team</Button>
            </Link>
          }
        />
      ) : (
        <ul className="divide-y divide-border border-y border-border">
          {links.map((link) => (
            <li key={link.id} className="flex items-center justify-between py-3 text-sm">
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
      )}
    </div>
  );
}
