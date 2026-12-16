import type { Metadata } from "next";
import { Badge, EmptyState } from "@growexa/ui";
import { isOpenAiConfigured } from "@growexa/ai";
import { PageHeader } from "@/components/crm/page-header";
import { FEATURE_FLAGS, isFeatureEnabled } from "@/lib/feature-flags";
import { dashboardSupabaseReady } from "@/lib/supabase";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Integration Centre" };

type IntegrationRow = {
  id: string;
  name: string;
  status: "connected" | "not_configured" | "gated" | "pending_approval";
  detail: string;
  usage: string;
};

export default async function IntegrationCentrePage() {
  await requireDashboardWorkspace("/app/integrations");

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
      status: isFeatureEnabled("instagramAutomationLive") ? "pending_approval" : "gated",
      detail: "Scaffolding on. Live send requires Meta App Review + credentials. Never exposes tokens in browser.",
      usage: "IG triggers / replies (fail-closed)",
    },
    {
      id: "meta-wa",
      name: "WhatsApp Cloud API",
      status: isFeatureEnabled("whatsappAutomationLive") ? "pending_approval" : "gated",
      detail: "Scaffolding on. Live send requires WABA + App Review.",
      usage: "WA triggers / replies (fail-closed)",
    },
    {
      id: "razorpay",
      name: "Razorpay",
      status: FEATURE_FLAGS.billingLive ? "connected" : "gated",
      detail: "Sandbox path exists in code. billingLive / paymentsProvider stay off until owner keys + approval.",
      usage: "Subscriptions, webhooks (signed)",
    },
    {
      id: "n8n",
      name: "n8n",
      status: "gated",
      detail: "Native workflow engine preferred. B-N8N-1 remains blocked until human license/ops decision.",
      usage: "External automation (not enabled)",
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Integration Centre"
        description="Status, permissions, and honesty for providers. No secrets rendered in the browser."
      />
      <ul className="divide-y divide-edge rounded-lg border border-edge">
        {rows.map((row) => (
          <li key={row.id} className="flex flex-wrap items-start justify-between gap-3 px-4 py-4">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-medium">{row.name}</p>
                <Badge
                  variant={
                    row.status === "connected"
                      ? "success"
                      : row.status === "not_configured"
                        ? "warning"
                        : "muted"
                  }
                >
                  {row.status.replaceAll("_", " ")}
                </Badge>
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
