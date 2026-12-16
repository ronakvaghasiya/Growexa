import type { Metadata } from "next";
import { Badge, EmptyState, Stack } from "@growexa/ui";
import { ProfileEditor } from "@/components/marketplace/profile-editor";
import { getMarketplaceGates } from "@/lib/marketplace";
import { fetchOwnerProfile } from "@/lib/marketplace/repo";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Marketplace profile" };

export default async function CreatorMarketplaceProfilePage() {
  const workspace = await requireDashboardWorkspace("/app/creator/profile");
  const gates = getMarketplaceGates();
  const profile = await fetchOwnerProfile(workspace.active.organizationId);

  return (
    <Stack className="gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Marketplace profile</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Niche, region, portfolio, and visibility. Private contact stays owner-only. Directory
          opt-in never invents follower counts.
        </p>
      </div>

      {!gates.directoryReadAllowed && !gates.catalogWriteAllowed ? (
        <EmptyState
          title="Marketplace unavailable"
          description="Directory reads and catalog writes are both off in this environment."
          action={<Badge variant="warning">Gated</Badge>}
        />
      ) : (
        <ProfileEditor
          catalogWriteAllowed={gates.catalogWriteAllowed}
          commercialLive={gates.marketplaceLiveFlag}
          initial={{
            id: profile?.id ?? null,
            displayName: profile?.displayName ?? "",
            headline: profile?.headline ?? "",
            bio: profile?.bio ?? "",
            niche: profile?.niche ?? "",
            region: profile?.region ?? "",
            platforms: (profile?.platforms ?? []).join(", "),
            portfolioUrls: (profile?.portfolioUrls ?? []).join("\n"),
            visibility: profile?.visibility ?? "private",
            directoryOptIn: profile?.directoryOptIn ?? false,
            status: profile?.status ?? "draft",
          }}
        />
      )}

      {!profile && gates.catalogWriteAllowed ? (
        <p className="text-sm text-ink-muted">
          No profile yet — save a draft above. Empty means empty, not fabricated reach.
        </p>
      ) : null}
    </Stack>
  );
}
