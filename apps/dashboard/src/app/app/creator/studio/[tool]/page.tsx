import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Button, EmptyState } from "@growexa/ui";
import { StudioErrorBanner } from "@/components/studio/studio-chrome";
import { StudioToolForm } from "@/components/studio/tool-form";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { getCreditSnapshot, listGenerations } from "@/lib/studio/studio-data";
import { getStudioTool, STUDIO_TOOL_IDS, type StudioToolId } from "@/lib/studio/tools";
import { requireDashboardWorkspace } from "@/lib/workspace";

export function generateStaticParams() {
  return STUDIO_TOOL_IDS.map((tool) => ({ tool }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ tool: string }>;
}): Promise<Metadata> {
  const { tool } = await params;
  const meta = getStudioTool(tool);
  return { title: meta ? meta.title : "AI Studio tool" };
}

export default async function StudioToolPage({
  params,
  searchParams,
}: {
  params: Promise<{ tool: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { tool: toolRaw } = await params;
  const toolMeta = getStudioTool(toolRaw);
  if (!toolMeta) notFound();
  const tool = toolMeta.id as StudioToolId;

  const workspace = await requireDashboardWorkspace(toolMeta.href);
  if (!isFeatureEnabled("aiStudioLive")) notFound();

  const query = await searchParams;
  const error = typeof query.error === "string" ? query.error : null;
  const generationId = typeof query.generation === "string" ? query.generation : null;

  const snapshot = await getCreditSnapshot(workspace.active.organizationId);
  let disabledReason: string | null = null;
  if (!snapshot.openaiConfigured) disabledReason = "AI generation unavailable — provider not configured.";
  else if (!snapshot.available) disabledReason = "Credits backend unavailable.";
  else if (snapshot.account.balance - snapshot.account.reserved < toolMeta.creditCost) {
    disabledReason = "Insufficient credits — grant credits from Usage or wait for a top-up.";
  }

  let latestOutput: unknown = null;
  if (generationId) {
    const history = await listGenerations({
      organizationId: workspace.active.organizationId,
      tool,
      page: 1,
    });
    latestOutput = history.rows.find((r) => r.id === generationId)?.output_json ?? null;
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <p className="text-sm">
          <Link href="/app/creator/studio" className="text-ink-muted hover:text-ink">
            ← AI Studio
          </Link>
        </p>
        <h1 className="font-display text-2xl font-semibold">{toolMeta.title}</h1>
        <p className="text-sm text-ink-muted">{toolMeta.description}</p>
        <p className="text-sm text-ink-muted">
          Cost: {toolMeta.creditCost} credit{toolMeta.creditCost === 1 ? "" : "s"} · Languages: EN /
          HI / GU
        </p>
      </div>

      <StudioErrorBanner code={error} />

      <StudioToolForm tool={tool} disabledReason={disabledReason} />

      {latestOutput ? (
        <section className="space-y-3" aria-label="Editable generation result">
          <h2 className="font-display text-lg font-semibold">Result</h2>
          <p className="text-sm text-ink-muted">
            Editable copy below. Saved to history for this workspace only.
          </p>
          <pre className="overflow-x-auto rounded-md border border-border bg-bg-muted p-3 text-sm whitespace-pre-wrap">
            {JSON.stringify(latestOutput, null, 2)}
          </pre>
          <Link href="/app/creator/studio/history">
            <Button variant="outline" size="sm">
              Open history
            </Button>
          </Link>
        </section>
      ) : null}

      {!latestOutput && !disabledReason ? (
        <EmptyState
          title="No result yet"
          description="Submit the form to generate structured output. Failures release reserved credits."
        />
      ) : null}
    </div>
  );
}
