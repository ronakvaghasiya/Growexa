/** Recommended automation templates — curated docs-backed catalog; gated ones marked simulated when integrations are not live. */

export type TemplateGate =
  | "available"
  | "gated_meta"
  | "gated_n8n"
  | "gated_billing"
  | "gated_marketplace"
  | "simulated";

export type AutomationTemplate = {
  id: string;
  title: string;
  description: string;
  href: string;
  orgTypes: Array<"agency" | "business" | "brand" | "creator">;
  gate: TemplateGate;
  gateLabel: string | null;
};

const SIMULATED = "Simulated — Not live — pending provider approval";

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
    gate: "simulated",
    gateLabel: SIMULATED,
  },
  {
    id: "ig-keyword-rule",
    title: "Instagram keyword rule",
    description: "Docs-backed rule builder pattern — simulated until Meta App Review.",
    href: "/app/automation",
    orgTypes: ["agency", "business"],
    gate: "simulated",
    gateLabel: SIMULATED,
  },
  {
    id: "wa-inbox",
    title: "WhatsApp inbox triage",
    description: "Cloud API inbox scaffolding — WABA + App Review required for live messaging.",
    href: "/app/automation",
    orgTypes: ["agency", "business"],
    gate: "simulated",
    gateLabel: SIMULATED,
  },
  {
    id: "wa-template-draft",
    title: "WhatsApp template draft",
    description: "Curated utility template draft — send stays gated until provider approval.",
    href: "/app/automation",
    orgTypes: ["agency", "business"],
    gate: "simulated",
    gateLabel: SIMULATED,
  },
  {
    id: "unified-inbox",
    title: "Unified IG + WA inbox",
    description: "Cross-channel inbox catalog entry — simulated; Meta live send not enabled.",
    href: "/app/automation",
    orgTypes: ["agency", "business"],
    gate: "simulated",
    gateLabel: SIMULATED,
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
    gate: "simulated",
    gateLabel: SIMULATED,
  },
  {
    id: "brand-campaign",
    title: "Brand campaign brief",
    description: "Campaign wizard — Unavailable until campaigns are live.",
    href: "/app/brand/campaigns",
    orgTypes: ["brand"],
    gate: "simulated",
    gateLabel: SIMULATED,
  },
  {
    id: "regional-directory",
    title: "Regional media directory browse",
    description: "Directory browse pattern — simulated; Gujarat invent import stays off.",
    href: "/app/brand/regional-media",
    orgTypes: ["brand"],
    gate: "simulated",
    gateLabel: SIMULATED,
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
      (t.id === "marketplace-profile" || t.id === "brand-campaign" || t.id === "regional-directory") &&
      opts?.marketplaceLive
    ) {
      return { ...t, gate: "available" as const, gateLabel: null };
    }
    return t;
  });
}
