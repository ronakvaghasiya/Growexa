import type { Metadata } from "next";
import { Badge, EmptyState, Stack } from "@growexa/ui";
import { ensureReferralCodeAction } from "@/lib/creator-tools/actions";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { createDashboardSupabase, dashboardSupabaseReady } from "@/lib/supabase";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Referrals" };

export default async function CreatorReferralsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const workspace = await requireDashboardWorkspace("/app/creator/tools/referrals");
  const live = isFeatureEnabled("creatorToolsLive");
  const billingLive = isFeatureEnabled("billingLive");
  const params = await searchParams;
  const error = typeof params.error === "string" ? params.error : null;
  const created = params.created === "1";

  let code: string | null = null;
  if (live && dashboardSupabaseReady()) {
    const supabase = await createDashboardSupabase();
    const { data } = await supabase
      .from("creator_referral_codes")
      .select("code")
      .eq("organization_id", workspace.active.organizationId)
      .maybeSingle();
    code = (data as { code?: string } | null)?.code ?? null;
  }

  return (
    <Stack className="gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Referral workflow</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Generate a workspace referral code. Reward settlement stays off until billingLive +
          founder program terms.
        </p>
      </div>

      {!live ? (
        <EmptyState
          title="Creator tools unavailable"
          description="creatorToolsLive is off."
          action={<Badge variant="warning">Unavailable</Badge>}
        />
      ) : (
        <>
          <Badge variant={billingLive ? "success" : "warning"}>
            {billingLive ? "Rewards eligible when program live" : "Code only — rewards not settled"}
          </Badge>
          {error ? (
            <p className="text-sm text-danger" role="alert">
              Could not generate code ({error}).
            </p>
          ) : null}
          {created ? (
            <p className="text-sm text-success" role="status">
              Referral code created.
            </p>
          ) : null}
          {code ? (
            <p className="font-mono text-lg">{code}</p>
          ) : (
            <form action={ensureReferralCodeAction}>
              <button type="submit" className="rounded-md bg-brand px-4 py-2 text-sm text-[#F7F6F2]">
                Generate referral code
              </button>
            </form>
          )}
        </>
      )}
    </Stack>
  );
}
