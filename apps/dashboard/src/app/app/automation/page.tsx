import type { Metadata } from "next";
import { Badge, Button, EmptyState, Input } from "@growexa/ui";
import { ErrorBanner, PageHeader } from "@/components/crm/page-header";
import { GatedPanel } from "@/components/gated-panel";
import {
  IgAccountStatus,
  IgAnalyticsPanel,
  IgGateBanner,
  IgRuleBuilder,
  IgRulesList,
  IgTemplatesForm,
} from "@/components/instagram/ig-automation-panels";
import {
  WaAccountStatus,
  WaAnalyticsPanel,
  WaConsentForm,
  WaGateBanner,
  WaInboxPanel,
  WaKnowledgeForm,
  WaTemplatesForm,
  WaTemplatesList,
} from "@/components/whatsapp/wa-automation-panels";
import { isN8nConfigured } from "@/lib/crm/automation";
import { createIngestCredentialAction } from "@/lib/crm/leads-actions";
import { loadIgAutomationWorkspace } from "@/lib/instagram/ig-data";
import { loadWaAutomationWorkspace } from "@/lib/whatsapp/wa-data";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Automation" };

export default async function AutomationPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const workspace = await requireDashboardWorkspace("/app/automation");
  const params = await searchParams;
  const error = typeof params.error === "string" ? params.error : null;
  const n8nReady = isN8nConfigured();
  const [ig, wa] = await Promise.all([
    loadIgAutomationWorkspace(workspace.active.organizationId),
    loadWaAutomationWorkspace(workspace.active.organizationId),
  ]);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Automation"
        description="Signed lead ingest, channel templates/rules, and WhatsApp inbox scaffolding. Live Meta send, unified social inbox, and embedded visual/n8n builders stay Unavailable until approvals — no fake messaging."
      />
      <ErrorBanner code={error} />

      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold">Unified social inbox</h2>
        <GatedPanel
          title="Live Meta unified inbox unavailable"
          description="Live cross-channel IG+WA product stays Unavailable until Meta App Review + WABA. Use the simulated inbox for local labeled threads only — never fabricated live conversations."
          badge="Unavailable — pending Meta approval"
          href="/app/automation/inbox"
          actionLabel="Open simulated inbox"
        />
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold">Visual automation builder</h2>
        <GatedPanel
          title="Native Growexa workflow canvas"
          description="Local drag-and-drop builder persists to workflow_definitions (simulation only). Embedded n8n OEM remains Unavailable (B-N8N-1) — outbound lead webhooks below are separate."
          badge="Simulated — local only"
          href="/app/automation/builder"
          actionLabel="Open workflow builder"
        />
        <GatedPanel
          title="Embedded n8n OEM unavailable"
          description="Customer-embedded n8n requires commercial OEM rights (B-N8N-1). Native Growexa canvas above is not an n8n unlock."
          badge="Unavailable — pending n8n OEM approval"
          href="/app/settings/integrations"
          actionLabel="View integrations"
        />
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold">Instagram automation</h2>
        <IgGateBanner gates={ig.gates} />
        <IgAccountStatus accounts={ig.accounts} gates={ig.gates} />
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold">Reply templates</h2>
        <IgTemplatesForm />
        {ig.templates.length > 0 ? (
          <ul className="divide-y divide-border border-y border-border text-sm">
            {ig.templates.map((t) => (
              <li key={t.id} className="py-2">
                <span className="font-medium">{t.name}</span>
                <span className="text-ink-muted"> — {t.body}</span>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold">Instagram rule form</h2>
        <p className="text-sm text-ink-muted">
          Form-based keyword/trigger rules only — not a visual canvas. Live send stays Not live —
          pending provider approval.
        </p>
        <IgRuleBuilder templates={ig.templates} />
        <IgRulesList rules={ig.rules} />
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold">Instagram analytics</h2>
        <IgAnalyticsPanel analytics={ig.analytics} />
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold">WhatsApp automation</h2>
        <WaGateBanner gates={wa.gates} />
        <WaAccountStatus accounts={wa.accounts} gates={wa.gates} />
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold">WhatsApp channel inbox</h2>
        <p className="text-sm text-ink-muted">
          WhatsApp-only scaffolding — not the unified social inbox product above.
        </p>
        <WaInboxPanel conversations={wa.conversations} />
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold">WhatsApp templates</h2>
        <WaTemplatesForm />
        <WaTemplatesList templates={wa.templates} />
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold">WhatsApp knowledge base</h2>
        <WaKnowledgeForm docs={wa.knowledgeDocs} />
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold">WhatsApp consent</h2>
        <WaConsentForm />
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold">WhatsApp analytics</h2>
        <WaAnalyticsPanel analytics={wa.analytics} />
      </section>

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
        <h2 className="font-display text-lg font-semibold">n8n lead webhooks</h2>
        <p className="text-sm text-ink-muted">
          Outbound signed dispatches only — not an embedded visual builder (see Unavailable panel
          above). OEM/template rights still require B-N8N-1 before commercial claims.
        </p>
        {n8nReady ? (
          <div className="flex items-center gap-2 text-sm">
            <Badge variant="success">Configured</Badge>
            <span>Approved keys: lead_created, lead_stage_changed, follow_up_due</span>
          </div>
        ) : (
          <EmptyState
            title="n8n webhook unavailable"
            description="Set N8N_LEAD_WEBHOOK_URL and N8N_LEAD_WEBHOOK_SECRET to enable outbound signed dispatches. License/template gate + replay protection are enforced in code. Visual builder stays Unavailable until B-N8N-1."
            action={<Badge variant="warning">Unavailable — pending approval</Badge>}
          />
        )}
      </section>
    </div>
  );
}
