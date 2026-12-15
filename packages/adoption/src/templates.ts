/** Recommended automation templates — gated ones labeled when integrations are not live. */

export type TemplateGate = "available" | "gated_meta" | "gated_n8n" | "gated_billing" | "gated_marketplace";

export type AutomationTemplate = {
  id: string;
  title: string;
  description: string;
  href: string;
  orgTypes: Array<"agency" | "business" | "brand" | "creator">;
  gate: TemplateGate;
  gateLabel: string | null;
};

export const AUTOMATION_TEMPLATES: AutomationTemplate[] = [
  {
    id: "lead-follow-up",
    title: "Lead follow-up reminder",
    description: "Schedule next actions on CRM leads — works when Lead CRM is live.",
    href: "/app/follow-ups",
    orgTypes: ["agency", "business"],
    gate: "available",
    gateLabel: null,
  },
  {
    id: "lead-ingest",
    title: "Signed lead ingest",
    description: "Create a credential for signed webhook ingest into your tenant.",
    href: "/app/automation",
    orgTypes: ["agency", "business"],
    gate: "available",
    gateLabel: null,
  },
  {
    id: "ig-auto-reply",
    title: "Instagram comment auto-reply",
    description: "Template replies for Instagram — live send requires Meta App Review.",
    href: "/app/automation",
    orgTypes: ["agency", "business"],
    gate: "gated_meta",
    gateLabel: "Meta not live",
  },
  {
    id: "wa-inbox",
    title: "WhatsApp inbox triage",
    description: "Cloud API inbox scaffolding — WABA + App Review required for live messaging.",
    href: "/app/automation",
    orgTypes: ["agency", "business"],
    gate: "gated_meta",
    gateLabel: "WhatsApp not live",
  },
  {
    id: "n8n-webhook",
    title: "n8n workflow hook",
    description: "External automation webhook — Unavailable until n8n is configured.",
    href: "/app/automation",
    orgTypes: ["agency", "business"],
    gate: "gated_n8n",
    gateLabel: "n8n not configured",
  },
  {
    id: "studio-caption",
    title: "AI caption draft",
    description: "Creator Studio caption tool — requires AI provider configuration.",
    href: "/app/creator/studio",
    orgTypes: ["creator"],
    gate: "available",
    gateLabel: null,
  },
  {
    id: "marketplace-profile",
    title: "Marketplace profile publish",
    description: "Creator marketplace listing — gated until marketplace is live.",
    href: "/app/creator/profile",
    orgTypes: ["creator"],
    gate: "gated_marketplace",
    gateLabel: "Marketplace not live",
  },
  {
    id: "brand-campaign",
    title: "Brand campaign brief",
    description: "Campaign wizard — Unavailable until campaigns are live.",
    href: "/app/brand/campaigns",
    orgTypes: ["brand"],
    gate: "gated_marketplace",
    gateLabel: "Campaigns not live",
  },
];

export function templatesForOrg(
  orgType: "agency" | "business" | "brand" | "creator",
  opts?: { n8nConfigured?: boolean; openaiConfigured?: boolean; marketplaceLive?: boolean },
): AutomationTemplate[] {
  return AUTOMATION_TEMPLATES.filter((t) => t.orgTypes.includes(orgType)).map((t) => {
    if (t.id === "n8n-webhook" && opts?.n8nConfigured) {
      return { ...t, gate: "available" as const, gateLabel: null };
    }
    if (t.id === "studio-caption" && opts?.openaiConfigured === false) {
      return {
        ...t,
        gate: "gated_n8n" as const,
        gateLabel: "AI provider not configured",
      };
    }
    if (
      (t.id === "marketplace-profile" || t.id === "brand-campaign") &&
      opts?.marketplaceLive
    ) {
      return { ...t, gate: "available" as const, gateLabel: null };
    }
    return t;
  });
}
