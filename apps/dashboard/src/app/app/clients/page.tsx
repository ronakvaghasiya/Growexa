import type { Metadata } from "next";
import Link from "next/link";
import { Button, EmptyState, Input } from "@growexa/ui";
import { ErrorBanner, PageHeader } from "@/components/crm/page-header";
import { SectionPanel } from "@/components/crm/section-panel";
import { requireDashboardWorkspace } from "@/lib/workspace";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { loadAgencyClientLinks } from "@/lib/agency/data";
import {
  createClientLinkAction,
  revokeClientLinkAction,
} from "@/lib/agency/client-link-actions";
import { GatedPanel } from "@/components/gated-panel";

export const metadata: Metadata = { title: "Clients" };

export default async function ClientsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const workspace = await requireDashboardWorkspace("/app/clients");
  const live = isFeatureEnabled("agencyClientsLive");
  const params = await searchParams;
  const error = typeof params.error === "string" ? params.error : null;
  const created = params.created === "1" || params.created === "true";
  const revoked = params.revoked === "1" || params.revoked === "true";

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
  const canWrite =
    workspace.active.organization.orgType === "agency" &&
    (workspace.active.role === "owner" || workspace.active.role === "admin");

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

      <ErrorBanner code={error} />
      {created ? (
        <p className="text-sm text-success" role="status">
          Client link created.
        </p>
      ) : null}
      {revoked ? (
        <p className="text-sm text-success" role="status">
          Client link revoked. Access ends immediately.
        </p>
      ) : null}

      {!available ? (
        <EmptyState
          title="Client data unavailable"
          description="Database is not configured. Client links fail closed — nothing is fabricated."
        />
      ) : (
        <>
          {canWrite ? (
            <SectionPanel title="Link a client">
              <form action={createClientLinkAction} className="grid max-w-xl gap-3">
                <label className="grid gap-1 text-sm" htmlFor="display_name">
                  <span className="font-medium">Display name</span>
                  <Input
                    id="display_name"
                    name="display_name"
                    maxLength={160}
                    required
                    autoComplete="organization"
                    placeholder="Client workspace name"
                  />
                </label>
                <label className="grid gap-1 text-sm" htmlFor="client_organization_id">
                  <span className="font-medium">Existing workspace ID (optional)</span>
                  <Input
                    id="client_organization_id"
                    name="client_organization_id"
                    maxLength={36}
                    autoComplete="off"
                    spellCheck={false}
                    placeholder="Leave blank to provision a new client shell"
                  />
                  <span className="text-xs text-ink-muted">
                    Blank provisions an empty business workspace and links it. Paste a UUID only
                    when linking an existing tenant you are authorized to manage.
                  </span>
                </label>
                <div>
                  <Button type="submit" size="sm">
                    Create client link
                  </Button>
                </div>
              </form>
            </SectionPanel>
          ) : null}

          {links.length === 0 ? (
            <SectionPanel title="Linked clients">
              <EmptyState
                title="No linked clients yet"
                description="Create an explicit agency↔client link above. Seed starts empty — Lead CRM on a business workspace does not invent clients or GMV."
              />
            </SectionPanel>
          ) : (
            <SectionPanel title="Linked clients">
              <ul className="divide-y divide-border">
                {links.map((link) => (
                  <li
                    key={link.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-0 py-2 text-sm first:pt-0 last:pb-0"
                  >
                    <div>
                      <div className="font-medium text-ink">
                        {link.displayName ?? "Client workspace"}
                      </div>
                      <div className="font-mono text-xs text-ink-muted">
                        {link.clientOrganizationId}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs uppercase tracking-wide text-ink-muted">
                        {link.status}
                      </span>
                      {canWrite ? (
                        <form action={revokeClientLinkAction}>
                          <input type="hidden" name="link_id" value={link.id} />
                          <Button type="submit" variant="outline" size="sm">
                            Revoke
                          </Button>
                        </form>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            </SectionPanel>
          )}
        </>
      )}
    </div>
  );
}
