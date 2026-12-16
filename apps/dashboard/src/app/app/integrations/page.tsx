import type { Metadata } from "next";
import { Badge, EmptyState } from "@growexa/ui";
import { isOpenAiConfigured } from "@growexa/ai";
import { evaluateBillingGates } from "@growexa/billing";
import { PageHeader } from "@/components/crm/page-header";
import { FEATURE_FLAGS, isFeatureEnabled } from "@/lib/feature-flags";
import { evaluateMetaGates } from "@/lib/instagram/gates";
import { isN8nConfigured } from "@/lib/crm/automation";
import { dashboardSupabaseReady } from "@/lib/supabase";
import { evaluateWhatsAppGates } from "@/lib/whatsapp/gates";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Integration Centre" };

type IntegrationRow = {
  id: string;
  name: string;
  status: "connected" | "partial" | "not_configured" | "gated" | "pending_approval";
  detail: string;
  usage: string;
};

function statusBadge(
  status: IntegrationRow["status"],
): "success" | "warning" | "muted" {
  if (status === "connected") return "success";
  if (status === "partial" || status === "not_configured") return "warning";
  return "muted";
}

export default async function IntegrationCentrePage() {
  await requireDashboardWorkspace("/app/integrations");

  const meta = evaluateMetaGates();
  const wa = evaluateWhatsAppGates();
  const billing = evaluateBillingGates();

  const rows: IntegrationRow[] = [
    {
      id: "supabase",
      name: "Supabase",
      status: dashboardSupabaseReady() ? "connected" : "not_configured",
      detail: dashboardSupabaseReady()
        ? "URL + anon key present. Service role server-only."
        : "Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.",
      usage: "Auth, CRM, agents, workflows",
    },
    {
      id: "openai",
      name: "OpenAI",
      status: isOpenAiConfigured() ? "connected" : "not_configured",
      detail: isOpenAiConfigured()
        ? "OPENAI_API_KEY present (server). Model via GROWEXA_AI_MODEL."
        : "Set OPENAI_API_KEY on dashboard server for Studio + Agents.",
      usage: "AI Studio, Agents, workflow AI nodes",
    },
    {
      id: "meta-ig",
      name: "Instagram (Meta)",
      status: meta.liveSendAllowed
        ? "connected"
        : meta.appConfigured
          ? "partial"
          : isFeatureEnabled("instagramAutomationLive")
            ? "pending_approval"
            : "gated",
      detail: meta.liveSendAllowed
        ? "App + encryption + META_APP_REVIEW_STATUS=approved — live send path unlocked in code."
        : meta.reasons.length
          ? `Scaffolding on. Blocking: ${meta.reasons.join("; ")}. Tokens never exposed in browser.`
          : "Scaffolding on. Live send requires Meta App Review + credentials.",
      usage: "IG triggers / replies (fail-closed until gates clear)",
    },
    {
      id: "meta-wa",
      name: "WhatsApp Cloud API",
      status: wa.liveSendAllowed
        ? "connected"
        : wa.wabaConfigured || wa.appConfigured
          ? "partial"
          : isFeatureEnabled("whatsappAutomationLive")
            ? "pending_approval"
            : "gated",
      detail: wa.liveSendAllowed
        ? "WABA + encryption + App Review approved — live send path unlocked in code."
        : wa.reasons.length
          ? `Scaffolding on. Blocking: ${wa.reasons.join("; ")}.`
          : "Scaffolding on. Live send requires WABA + App Review.",
      usage: "WA triggers / replies (fail-closed until gates clear)",
    },
    {
      id: "razorpay",
      name: "Razorpay",
      status: billing.liveChargesAllowed
        ? "connected"
        : billing.razorpayConfigured
          ? FEATURE_FLAGS.billingLive
            ? "partial"
            : "gated"
          : "not_configured",
      detail: billing.liveChargesAllowed
        ? "Keys + webhook + price/payment live flags — charges allowed."
        : billing.reasons.length
          ? `Blocking: ${billing.reasons.join("; ")}. billingLive stays ${FEATURE_FLAGS.billingLive}.`
          : "Sandbox path exists in code. Keys + founder price lock required.",
      usage: "Subscriptions, webhooks (signed)",
    },
    {
      id: "n8n",
      name: "n8n",
      status: isN8nConfigured() ? "partial" : "gated",
      detail: isN8nConfigured()
        ? "Webhook URL/secret present for outbound lead dispatch. Embedded n8n OEM still B-N8N-1."
        : "Native workflow engine preferred. Set N8N_LEAD_WEBHOOK_URL + secret for outbound only; B-N8N-1 blocks OEM canvas.",
      usage: "External automation (OEM not enabled)",
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Integration Centre"
        description="Live env/gate status for providers. No secrets rendered in the browser."
      />
      <ul className="divide-y divide-edge rounded-lg border border-edge">
        {rows.map((row) => (
          <li key={row.id} className="flex flex-wrap items-start justify-between gap-3 px-4 py-4">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-medium">{row.name}</p>
                <Badge variant={statusBadge(row.status)}>{row.status.replaceAll("_", " ")}</Badge>
              </div>
              <p className="text-sm text-ink-muted">{row.detail}</p>
              <p className="text-xs text-ink-muted">Usage: {row.usage}</p>
            </div>
            <div className="text-xs text-ink-muted">
              {row.status === "connected" ? "Reconnect via env" : "Configure via env / approvals"}
            </div>
          </li>
        ))}
      </ul>
      <EmptyState
        title="Webhook health"
        description="Per-provider webhook delivery metrics appear here when live providers are connected. Currently no live webhook traffic claimed."
        action={<Badge variant="muted">No live webhooks</Badge>}
      />
    </div>
  );
}
