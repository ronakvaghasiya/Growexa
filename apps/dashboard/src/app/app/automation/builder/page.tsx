import type { Metadata } from "next";
import { Badge } from "@growexa/ui";
import { ErrorBanner, PageHeader } from "@/components/crm/page-header";
import { WorkflowCanvas } from "@/components/workflows/workflow-canvas";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { createDashboardSupabase, dashboardSupabaseReady } from "@/lib/supabase";
import { emptyGraph, type WorkflowGraph } from "@/lib/workflows/schema";
import { requireDashboardWorkspace } from "@/lib/workspace";
import { GatedPanel } from "@/components/gated-panel";

export const metadata: Metadata = { title: "Workflow builder" };

export default async function WorkflowBuilderPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const workspace = await requireDashboardWorkspace("/app/automation/builder");
  const params = await searchParams;
  const error = typeof params.error === "string" ? params.error : null;

  if (!isFeatureEnabled("nativeWorkflowBuilderLive")) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Native workflow builder"
          description="Growexa canvas for local simulation — separate from n8n OEM."
        />
        <GatedPanel
          title="Native builder unavailable"
          description="Enable nativeWorkflowBuilderLive for local simulation drafts."
          badge="Unavailable"
        />
      </div>
    );
  }

  let workflowId: string | null = null;
  let initialName = "Simulated workflow";
  let initialGraph: WorkflowGraph = emptyGraph();

  if (dashboardSupabaseReady()) {
    const supabase = await createDashboardSupabase();
    const { data: def } = await supabase
      .from("workflow_definitions")
      .select("id, name, current_version")
      .eq("organization_id", workspace.active.organizationId)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (def) {
      workflowId = (def as { id: string }).id;
      initialName = (def as { name: string }).name;
      const version = (def as { current_version: number }).current_version;
      const { data: ver } = await supabase
        .from("workflow_versions")
        .select("graph")
        .eq("workflow_id", workflowId)
        .eq("version", version)
        .maybeSingle();
      if (ver?.graph) initialGraph = ver.graph as WorkflowGraph;
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Native workflow builder"
        description="Drag nodes to compose local simulation graphs. Embedded n8n OEM stays Unavailable (B-N8N-1). Meta live send never runs from this canvas."
      />
      <div className="flex flex-wrap gap-2">
        <Badge variant="warning">Simulated — local only</Badge>
        <Badge variant="warning">Not live — pending provider approval</Badge>
      </div>
      <ErrorBanner code={error} />
      <WorkflowCanvas
        workflowId={workflowId}
        initialName={initialName}
        initialGraph={initialGraph}
      />
    </div>
  );
}
