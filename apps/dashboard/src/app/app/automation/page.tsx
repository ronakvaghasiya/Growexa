import type { Metadata } from "next";
import { Badge, Button, EmptyState, Input } from "@growexa/ui";
import { ErrorBanner, PageHeader } from "@/components/crm/page-header";
import { isN8nConfigured } from "@/lib/crm/automation";
import { createIngestCredentialAction } from "@/lib/crm/leads-actions";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Automation" };

export default async function AutomationPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireDashboardWorkspace("/app/automation");
  const params = await searchParams;
  const error = typeof params.error === "string" ? params.error : null;
  const n8nReady = isN8nConfigured();

  return (
    <div className="space-y-8">
      <PageHeader
        title="Automation"
        description="Signed lead ingest + permitted n8n workflows. No fake “Connected to Instagram”."
      />
      <ErrorBanner code={error} />

      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold">Lead ingest webhook</h2>
        <p className="text-sm text-ink-muted">
          POST <code className="font-mono text-xs">/api/leads/ingest</code> with headers{" "}
          <code className="font-mono text-xs">X-Growexa-Org-Id</code>,{" "}
          <code className="font-mono text-xs">X-Growexa-Signature: sha256=&lt;hmac&gt;</code>,{" "}
          <code className="font-mono text-xs">X-Growexa-Idempotency-Key</code>. Secret is hashed at
          rest — paste plaintext only once when creating a credential.
        </p>
        <form action={createIngestCredentialAction} className="grid max-w-lg gap-2">
          <Input name="name" placeholder="Credential name" defaultValue="Website form" maxLength={80} />
          <Input
            name="secret"
            type="password"
            required
            minLength={16}
            placeholder="Shared secret (≥16 chars)"
            autoComplete="new-password"
          />
          <Button type="submit" size="sm">
            Store credential hash
          </Button>
        </form>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold">n8n lead workflows</h2>
        {n8nReady ? (
          <div className="flex items-center gap-2 text-sm">
            <Badge variant="success">Configured</Badge>
            <span>Approved keys: lead_created, lead_stage_changed, follow_up_due</span>
          </div>
        ) : (
          <EmptyState
            title="Agency-managed / Not connected"
            description="Set N8N_LEAD_WEBHOOK_URL and N8N_LEAD_WEBHOOK_SECRET to enable outbound signed dispatches. License/template gate + replay protection are enforced in code."
            action={<Badge variant="warning">Gated</Badge>}
          />
        )}
      </section>
    </div>
  );
}
