import type { Metadata } from "next";
import Link from "next/link";
import { Badge, EmptyState } from "@growexa/ui";
import { GatedPanel } from "@/components/gated-panel";
import { StudioShell } from "@/components/studio/studio-chrome";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { getCreditSnapshot, toolCatalogForUi } from "@/lib/studio/studio-data";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "AI Studio" };

export default async function CreatorStudioPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const workspace = await requireDashboardWorkspace("/app/creator/studio");
  const params = await searchParams;
  const error = typeof params.error === "string" ? params.error : null;

  if (!isFeatureEnabled("aiStudioLive")) {
    return (
      <div className="space-y-4">
        <h1 className="font-display text-2xl font-semibold">AI Studio</h1>
        <GatedPanel
          title="AI Studio is gated"
          description="Feature flag aiStudioLive is off. Generation tools stay unavailable."
        />
      </div>
    );
  }

  const snapshot = await getCreditSnapshot(workspace.active.organizationId);
  const tools = toolCatalogForUi();

  return (
    <StudioShell
      title="AI Studio"
      description="Authorized creator workspace tools. Live model calls require OPENAI_API_KEY; credits must cover each generation. No fabricated metrics."
      snapshot={snapshot}
      current="catalog"
      error={error}
    >
      {!snapshot.openaiConfigured ? (
        <EmptyState
          title="Model calls gated"
          description="Set OPENAI_API_KEY on the server to enable live generation. UI stays honest — no fake outputs."
        />
      ) : null}

      <ul className="divide-y divide-border border-y border-border">
        {tools.map((tool) => (
          <li key={tool.id} className="flex flex-wrap items-start justify-between gap-3 py-4">
            <div className="space-y-1">
              <Link href={tool.href} className="font-medium text-ink hover:underline">
                {tool.title}
              </Link>
              <p className="max-w-xl text-sm text-ink-muted">{tool.description}</p>
            </div>
            <Badge variant="muted">{tool.creditCost} credit{tool.creditCost === 1 ? "" : "s"}</Badge>
          </li>
        ))}
      </ul>
    </StudioShell>
  );
}
