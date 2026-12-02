import type { Metadata } from "next";
import Link from "next/link";
import { Badge, EmptyState } from "@growexa/ui";
import { PageHeader } from "@/components/crm/page-header";
import { SectionPanel } from "@/components/crm/section-panel";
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
      <div className="space-y-6">
        <PageHeader
          title="AI Studio"
          description="Authorized creator workspace tools. Live generation needs an AI provider and credits."
        />
        <GatedPanel
          title="AI Studio unavailable"
          description="Generation tools stay unavailable until AI Studio is enabled for this environment."
        />
      </div>
    );
  }

  const snapshot = await getCreditSnapshot(workspace.active.organizationId);
  const tools = toolCatalogForUi();

  return (
    <StudioShell
      title="AI Studio"
      description="Authorized creator workspace tools. Live generation needs an AI provider and credits. No fabricated metrics."
      snapshot={snapshot}
      current="catalog"
      error={error}
    >
      {!snapshot.openaiConfigured ? (
        <EmptyState
          title="Model calls unavailable"
          description="AI generation is unavailable until a provider is configured. No fake outputs are shown."
        />
      ) : null}

      <SectionPanel title="Tools">
        <ul className="divide-y divide-border">
          {tools.map((tool) => (
            <li
              key={tool.id}
              className="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"
            >
              <div className="space-y-1">
                <Link href={tool.href} className="font-medium text-ink hover:underline">
                  {tool.title}
                </Link>
                <p className="max-w-xl text-sm text-ink-muted">{tool.description}</p>
              </div>
              <Badge variant="muted">
                {tool.creditCost} credit{tool.creditCost === 1 ? "" : "s"}
              </Badge>
            </li>
          ))}
        </ul>
      </SectionPanel>
    </StudioShell>
  );
}
