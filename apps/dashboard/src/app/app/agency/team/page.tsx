import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Button, EmptyState, Input } from "@growexa/ui";
import { ErrorBanner, PageHeader } from "@/components/crm/page-header";
import { SectionPanel } from "@/components/crm/section-panel";
import { requireDashboardWorkspace } from "@/lib/workspace";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { loadAgencyTeamInvitations } from "@/lib/agency/data";
import {
  createTeamInvitationAction,
  revokeTeamInvitationAction,
} from "@/lib/agency/invitation-actions";
import { INVITE_FLASH_COOKIE } from "@/lib/agency/invitations";
import { GatedPanel } from "@/components/gated-panel";

export const metadata: Metadata = { title: "Agency team" };

export default async function AgencyTeamPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const workspace = await requireDashboardWorkspace("/app/agency/team");
  const live = isFeatureEnabled("agencyClientsLive");
  const params = await searchParams;
  const error = typeof params.error === "string" ? params.error : null;
  const created = params.created === "1" || params.created === "true";
  const revoked = params.revoked === "1" || params.revoked === "true";

  // Flash cookie set by create action (maxAge 120s). Read-only here — RSC cannot mutate cookies.
  const cookieStore = await cookies();
  const redeemFlash = cookieStore.get(INVITE_FLASH_COOKIE)?.value ?? null;

  if (!live) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Team"
          description="Invite and remove members with audited membership changes."
        />
        <GatedPanel
          title="Team management unavailable"
          description="Invitations and membership changes stay unavailable until multi-client workspaces are enabled."
        />
      </div>
    );
  }

  const { available, invitations } = await loadAgencyTeamInvitations(
    workspace.active.organizationId,
  );
  const canWrite =
    workspace.active.organization.orgType === "agency" &&
    (workspace.active.role === "owner" || workspace.active.role === "admin");
  const canInviteOwner = workspace.active.role === "owner";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Team"
        description="Invite and remove members with expiring, single-use invitations. Changes are audited; no privilege escalation."
      />

      <ErrorBanner code={error} />
      {created ? (
        <p className="text-sm text-success" role="status">
          Invitation saved. Email delivery pending SMTP — share the redeem link out of band (shown
          once below when available).
        </p>
      ) : null}
      {revoked ? (
        <p className="text-sm text-success" role="status">
          Invitation revoked. It can no longer be accepted.
        </p>
      ) : null}
      {redeemFlash ? (
        <SectionPanel title="Redeem link (copy once)">
          <p className="mb-2 text-sm text-ink-muted">
            Not emailed. Copy and share securely. This link is shown once and the token is not stored
            in plaintext.
          </p>
          <code
            className="block break-all rounded-md border border-border bg-bg-muted px-3 py-2 text-xs text-ink"
            data-testid="invite-redeem-path"
          >
            {redeemFlash}
          </code>
        </SectionPanel>
      ) : null}

      {!available ? (
        <EmptyState
          title="Team data unavailable"
          description="Unavailable without a configured database. Invitations are not fabricated."
        />
      ) : (
        <>
          {canWrite ? (
            <SectionPanel title="Invite a teammate">
              <form action={createTeamInvitationAction} className="grid max-w-xl gap-3">
                <label className="grid gap-1 text-sm" htmlFor="email">
                  <span className="font-medium">Email</span>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    maxLength={320}
                    required
                    autoComplete="email"
                    placeholder="teammate@example.com"
                  />
                </label>
                <label className="grid gap-1 text-sm" htmlFor="team_role">
                  <span className="font-medium">Team role</span>
                  <select
                    id="team_role"
                    name="team_role"
                    defaultValue="staff"
                    className="h-10 rounded-md border border-border bg-surface px-3 text-sm text-ink"
                  >
                    <option value="staff">Staff</option>
                    <option value="manager">Manager</option>
                    {canInviteOwner ? <option value="owner">Owner</option> : null}
                  </select>
                </label>
                <p className="text-xs text-ink-muted">
                  Invites expire in 7 days and are single-use. Seat limits apply. Invite email is not
                  sent until SMTP is configured — a redeem link is shown once after create.
                </p>
                <div>
                  <Button type="submit" size="sm">
                    Create invitation
                  </Button>
                </div>
              </form>
            </SectionPanel>
          ) : null}

          {invitations.length === 0 ? (
            <SectionPanel title="Pending invitations">
              <EmptyState
                title="No pending invitations"
                description="Owners and admins can invite staff or managers. Accepted invites are single-use; seat limits apply."
              />
            </SectionPanel>
          ) : (
            <SectionPanel title="Pending invitations">
              <ul className="divide-y divide-border">
                {invitations.map((invite) => (
                  <li
                    key={invite.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-0 py-2 text-sm first:pt-0 last:pb-0"
                  >
                    <div>
                      <div className="font-medium text-ink">{invite.email}</div>
                      <div className="text-xs text-ink-muted">
                        {invite.teamRole} · expires{" "}
                        {new Date(invite.expiresAt).toLocaleDateString(undefined, {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs uppercase tracking-wide text-ink-muted">
                        {invite.status}
                      </span>
                      {canWrite ? (
                        <form action={revokeTeamInvitationAction}>
                          <input type="hidden" name="invitation_id" value={invite.id} />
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
