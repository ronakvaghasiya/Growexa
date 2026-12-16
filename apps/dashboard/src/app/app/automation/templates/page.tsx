import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Button, EmptyState } from "@growexa/ui";
import { ErrorBanner, PageHeader } from "@/components/crm/page-header";
import { GatedPanel } from "@/components/gated-panel";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { createDashboardSupabase, dashboardSupabaseReady } from "@/lib/supabase";
import { importWorkflowTemplateAction } from "@/lib/workflows/workflow-actions";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Workflow templates" };

type Template = {
  id: string;
  name: string;
  industry: string;
  description: string;
  channel: string;
  requires_integrations: string[];
};

export default async function WorkflowTemplatesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireDashboardWorkspace("/app/automation/templates");
  const params = await searchParams;
  const error = typeof params.error === "string" ? params.error : null;

  if (!isFeatureEnabled("nativeWorkflowBuilderLive")) {
    return (
      <div className="space-y-6">
        <PageHeader title="Workflow templates" description="Industry starter graphs." />
        <GatedPanel title="Unavailable" description="Native builder flag is off." badge="Unavailable" />
      </div>
    );
  }

  let templates: Template[] = [];
  if (dashboardSupabaseReady()) {
    const supabase = await createDashboardSupabase();
    const { data } = await supabase
      .from("workflow_templates")
      .select("id, name, industry, description, channel, requires_integrations")
      .order("industry")
      .limit(50);
    templates = (data ?? []) as Template[];
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Workflow templates"
        description="Executable local/sim graphs for common industries. Live Meta/WA send stays blocked until integrations are approved. n8n remains separately gated (B-N8N-1)."
        actions={
          <Link href="/app/automation/builder" className="text-sm text-teal underline-offset-2 hover:underline">
            Builder
          </Link>
        }
      />
      {error ? <ErrorBanner code={error} /> : null}
      {templates.length === 0 ? (
        <EmptyState
          title="No templates loaded"
          description="Apply migration 20261216130000 (or seed) to load industry templates. Empty is honest — not fabricated."
        />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {templates.map((tpl) => (
            <li key={tpl.id} className="space-y-3 rounded-lg border border-edge p-4">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-medium text-ink">{tpl.name}</h2>
                <Badge variant="muted">{tpl.industry}</Badge>
                <Badge variant="info">{tpl.channel}</Badge>
              </div>
              <p className="text-sm text-ink-muted">{tpl.description}</p>
              {(tpl.requires_integrations?.length ?? 0) > 0 ? (
                <p className="text-xs text-ink-muted">
                  Needs: {tpl.requires_integrations.join(", ")} (local exec works; live send gated)
                </p>
              ) : (
                <p className="text-xs text-ink-muted">No external integration required for local run</p>
              )}
              <form action={importWorkflowTemplateAction}>
                <input type="hidden" name="templateId" value={tpl.id} />
                <Button type="submit" size="sm" variant="secondary">
                  Import as draft
                </Button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
