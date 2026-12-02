import type { Metadata } from "next";
import Link from "next/link";
import {
  BrandMark,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Container,
  Input,
  PageShell,
} from "@growexa/ui";
import { acceptTeamInvitationAction } from "@/lib/agency/invitation-actions";
import { dashboardSupabaseReady, createDashboardSupabase } from "@/lib/supabase";
import { isFeatureEnabled } from "@/lib/feature-flags";

export const metadata: Metadata = { title: "Accept agency invitation" };

const ERROR_COPY: Record<string, string> = {
  invalid_token: "That invitation link is invalid.",
  invitation_expired: "That invitation has expired.",
  invitation_not_pending: "That invitation was already used or revoked.",
  email_mismatch: "Sign in with the email address that received this invite.",
  email_unverified: "Verify your email before accepting an invitation.",
  email_required: "Your account needs a verified email to accept.",
  not_found: "Invitation not found.",
  forbidden: "You cannot accept this invitation.",
  agency_team_gated: "Team invitations are unavailable in this environment.",
  supabase_unconfigured: "Database is not configured in this environment.",
  accept_failed: "Could not accept the invitation.",
};

export default async function AcceptAgencyInvitePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const token = typeof params.token === "string" ? params.token.trim() : "";
  const error = typeof params.error === "string" ? params.error : null;
  const live = isFeatureEnabled("agencyClientsLive");
  const ready = dashboardSupabaseReady();

  let signedInEmail: string | null = null;
  if (ready) {
    try {
      const supabase = await createDashboardSupabase();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      signedInEmail = user?.email ?? null;
    } catch {
      signedInEmail = null;
    }
  }

  return (
    <PageShell>
      <Container className="py-16">
        <Card className="mx-auto max-w-lg">
          <CardHeader>
            <div className="mb-3 flex items-center gap-2.5">
              <BrandMark className="h-8 w-8" />
              <span className="font-display text-lg font-semibold tracking-tight text-ink">
                Growexa
              </span>
            </div>
            <CardTitle>Accept agency invitation</CardTitle>
            <CardDescription>
              Redeem a single-use invite link. Email delivery still requires SMTP — share the link
              out of band until then. Your signed-in email must match the invite.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {error ? (
              <p className="rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger" role="alert">
                {ERROR_COPY[error] ?? `Could not accept (${error}).`}
              </p>
            ) : null}

            {!live || !ready ? (
              <p className="text-sm text-ink-muted">
                Invitation redeem is unavailable until agency workspaces and the database are
                configured.
              </p>
            ) : (
              <form action={acceptTeamInvitationAction} className="grid gap-3">
                <label className="grid gap-1 text-sm" htmlFor="token">
                  <span className="font-medium">Invite token</span>
                  <Input
                    id="token"
                    name="token"
                    required
                    defaultValue={token}
                    autoComplete="off"
                    spellCheck={false}
                    placeholder="Paste invite token from redeem link"
                  />
                </label>
                {signedInEmail ? (
                  <p className="text-xs text-ink-muted">
                    Signed in as {signedInEmail}. This must match the invited email.
                  </p>
                ) : (
                  <p className="text-xs text-ink-muted">
                    You will be asked to sign in if you are not already authenticated.
                  </p>
                )}
                <Button type="submit">Accept invitation</Button>
              </form>
            )}

            <p className="text-sm text-ink-muted">
              <Link href="/login" className="underline-offset-2 hover:underline">
                Sign in
              </Link>
              {" · "}
              <Link href="/app" className="underline-offset-2 hover:underline">
                Open dashboard
              </Link>
            </p>
          </CardContent>
        </Card>
      </Container>
    </PageShell>
  );
}
