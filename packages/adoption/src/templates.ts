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
    description: "Simulated inbox available locally; live Meta cross-channel product stays Unavailable until App Review.",
    href: "/app/automation/inbox",
    orgTypes: ["agency", "business"],
    gate: "simulated",
    gateLabel: "Simulated inbox — live pending Meta approval",
  },
  {
    id: "native-workflow-builder",
    title: "Native Growexa workflow builder",
    description: "Local drag-and-drop canvas against workflow_definitions — simulation only; not n8n OEM.",
    href: "/app/automation/builder",
    orgTypes: ["agency", "business"],
    gate: "simulated",
    gateLabel: "Simulated — local only",
  },
  {
    id: "visual-n8n-builder",
    title: "Visual automation / n8n builder",
    description: "Embedded n8n OEM canvas — Unavailable until B-N8N-1. Native Growexa builder is separate.",
    href: "/app/automation",
    orgTypes: ["agency", "business"],
    gate: "gated_n8n",
    gateLabel: "Unavailable — pending n8n OEM approval",
  },
  {
    id: "n8n-webhook",
    title: "n8n lead webhook",
    description: "Outbound signed lead dispatch — Unavailable until webhook env is configured (not a visual builder).",
    href: "/app/automation",
    orgTypes: ["agency", "business"],
    gate: "gated_n8n",
    gateLabel: "Unavailable — n8n webhook not configured",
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
    // Webhook env ≠ visual builder OEM (B-N8N-1); only unlock outbound hook entry.
    if (t.id === "n8n-webhook" && opts?.n8nConfigured) {
      return { ...t, gate: "available" as const, gateLabel: null };
    }
    if (t.id === "visual-n8n-builder") {
      return t; // always Unavailable until human B-N8N-1 — never auto-unlock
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
