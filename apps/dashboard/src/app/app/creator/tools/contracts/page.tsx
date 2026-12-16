import type { Metadata } from "next";
import { Badge, EmptyState, Stack } from "@growexa/ui";
import { saveCollabContractAction } from "@/lib/creator-tools/actions";
import { defaultCollabContractBody } from "@/lib/creator-tools/contracts";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { createDashboardSupabase, dashboardSupabaseReady } from "@/lib/supabase";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Collaboration contracts" };

export default async function CreatorContractsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const workspace = await requireDashboardWorkspace("/app/creator/tools/contracts");
  const live = isFeatureEnabled("creatorToolsLive");
  const params = await searchParams;
  const saved = params.saved === "1";
  const defaultBody = defaultCollabContractBody({
    creatorName: workspace.active.organization.name,
    brandName: "Brand name",
    deliverables: "Describe deliverables…",
    feeInr: "0",
  });

  let contracts: Array<{ id: string; title: string; counterparty_name: string; status: string }> =
    [];
  if (live && dashboardSupabaseReady()) {
    const supabase = await createDashboardSupabase();
    const { data } = await supabase
      .from("creator_collab_contracts")
      .select("id, title, counterparty_name, status")
      .eq("organization_id", workspace.active.organizationId)
      .order("created_at", { ascending: false })
      .limit(50);
    contracts = (data ?? []) as typeof contracts;
  }

  return (
    <Stack className="gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Collaboration contracts</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Draft templates only — not e-sign and not legal advice.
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
          {saved ? <p className="text-sm text-ink-muted">Contract draft saved.</p> : null}
          <form action={saveCollabContractAction} className="space-y-3 border-y border-border py-6">
            <label className="block text-sm">
              <span className="text-ink-muted">Title</span>
              <input
                name="title"
                required
                className="mt-1 w-full rounded-md border border-border bg-transparent px-3 py-2"
              />
            </label>
            <label className="block text-sm">
              <span className="text-ink-muted">Counterparty</span>
              <input
                name="counterpartyName"
                required
                className="mt-1 w-full rounded-md border border-border bg-transparent px-3 py-2"
              />
            </label>
            <label className="block text-sm">
              <span className="text-ink-muted">Fee (INR, optional)</span>
              <input
                name="feeInr"
                type="number"
                min={0}
                className="mt-1 w-full rounded-md border border-border bg-transparent px-3 py-2"
              />
            </label>
            <label className="block text-sm">
              <span className="text-ink-muted">Body (markdown)</span>
              <textarea
                name="bodyMarkdown"
                rows={12}
                required
                defaultValue={defaultBody}
                className="mt-1 w-full rounded-md border border-border bg-transparent px-3 py-2 font-mono text-xs"
              />
            </label>
            <button type="submit" className="rounded-md bg-brand px-4 py-2 text-sm text-[#F7F6F2]">
              Save draft contract
            </button>
          </form>

          {contracts.length === 0 ? (
            <EmptyState
              title="No contracts yet"
              description="Honest empty — drafts appear after you save one."
              action={<Badge variant="warning">Empty</Badge>}
            />
          ) : (
            <ul className="divide-y divide-border border-y border-border">
              {contracts.map((c) => (
                <li key={c.id} className="py-3 text-sm">
                  {c.title} · {c.counterparty_name} · {c.status}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </Stack>
  );
}
