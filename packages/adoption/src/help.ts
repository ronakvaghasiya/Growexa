/** Documentation corpus for Help Centre + docs-grounded AI assistant. */

export type HelpArticle = {
  id: string;
  title: string;
  category: "getting-started" | "crm" | "agency" | "creator" | "brand" | "admin" | "security" | "billing";
  tags: string[];
  summary: string;
  body: string;
  roles: Array<"agency" | "business" | "brand" | "creator" | "media_partner" | "platform_admin" | "all">;
};

export const HELP_ARTICLES: HelpArticle[] = [
  {
    id: "welcome-workspace",
    title: "Welcome to your workspace",
    category: "getting-started",
    tags: ["onboarding", "tour", "checklist"],
    summary: "First login welcome, optional tour, and Getting Started checklist.",
    body: `After email verification and role onboarding, Growexa shows a personalized welcome once.
You can take an optional spotlight tour (Next, Back, Skip, Resume, Restart). Progress is saved
server-side per user and organization. The Getting Started checklist marks items complete only
when real actions exist in your tenant (for example a lead row or client link) — never dummy progress.`,
    roles: ["all"],
  },
  {
    id: "lead-crm",
    title: "Lead CRM basics",
    category: "crm",
    tags: ["leads", "pipeline", "follow-ups"],
    summary: "Create leads, move pipeline stages, and schedule follow-ups.",
    body: `Agency and business workspaces use Lead CRM when enabled. Leads are tenant-scoped with RLS.
Pipeline stages reflect stored statuses. Follow-ups attach to leads. Empty lists mean no data —
Growexa does not invent metrics for screenshots or demos.`,
    roles: ["agency", "business"],
  },
  {
    id: "agency-clients",
    title: "Agency client links",
    category: "agency",
    tags: ["clients", "grants", "tenant"],
    summary: "Explicit agency↔client grants; no cross-tenant aggregation.",
    body: `Agencies link client organizations through authorized create/revoke flows. Only granted clients
appear in Clients and Multi-client views. Cross-tenant reads fail closed.`,
    roles: ["agency"],
  },
  {
    id: "automation-gates",
    title: "Automation and Meta channels",
    category: "crm",
    tags: ["instagram", "whatsapp", "meta", "n8n"],
    summary: "Instagram and WhatsApp stay fail-closed until provider approval.",
    body: `Automation pages show account status and templates, but live Meta sends require App Review,
credentials, and founder approval. Provider checklists under Settings → Integrations show
Live / Pending / Not live honestly. Do not treat gated modules as production messaging.`,
    roles: ["agency", "business"],
  },
  {
    id: "ai-studio",
    title: "AI Studio",
    category: "creator",
    tags: ["openai", "studio", "credits"],
    summary: "Generation requires a configured AI provider.",
    body: `AI Studio tools run only when OPENAI (or the configured provider) is present for the environment.
Without a key, tools show Unavailable — Growexa does not fabricate generations. Credit usage is
tracked when the credits backend is available.`,
    roles: ["creator"],
  },
  {
    id: "brand-gated",
    title: "Brand campaigns and discovery",
    category: "brand",
    tags: ["campaigns", "marketplace", "gated"],
    summary: "Brand modules stay gated until marketplace/campaigns are live.",
    body: `Brand overview and campaign routes exist as commercial chrome. Live discovery, settlements,
and campaign wizard actions stay Unavailable until marketplace and campaign flags plus approvals
are in place. Empty and gated states are intentional.`,
    roles: ["brand"],
  },
  {
    id: "media-partner",
    title: "Media partner surfaces",
    category: "getting-started",
    tags: ["regional-media", "media"],
    summary: "Media pages map to authorized regional media routes — not a separate self-serve org type.",
    body: `Growexa maps “media partner” tours to authorized /app/media and regional media navigation.
Directory, bookings, and import stay Unavailable until regional media is approved. There is no
separate self-serve media_partner org_type in the database enum.`,
    roles: ["media_partner", "agency", "business"],
  },
  {
    id: "billing-honesty",
    title: "Billing and subscriptions",
    category: "billing",
    tags: ["razorpay", "subscription", "pilot"],
    summary: "Live charges stay off until Razorpay and price approval.",
    body: `Subscription interest can be recorded for pilots. Live Razorpay charges require test/live keys,
approved price lock, and billingLive. Invoices and refunds appear only from verified payment rows.
Commercial admin metrics show ₹0 or Unavailable when ledgers are empty — never invented GMV.`,
    roles: ["all"],
  },
  {
    id: "admin-activation",
    title: "Super Admin activation tracking",
    category: "admin",
    tags: ["activation", "onboarding", "tour"],
    summary: "Track welcome, tour, and onboarding completion from persisted progress.",
    body: `Operators review users and organizations with real onboarding timestamps. Activation uses
user_adoption_progress (welcome seen, tour status, wizard completion). Support ticket queues remain
Unavailable until a support_tickets schema and inbox backend ship — do not invent a live helpdesk.`,
    roles: ["platform_admin"],
  },
  {
    id: "security-rls",
    title: "Tenant isolation and security",
    category: "security",
    tags: ["rls", "tenant", "mfa"],
    summary: "RLS, membership checks, and admin MFA.",
    body: `Customer data is scoped by organization_id with force RLS. Platform admins use a separate app
with MFA (AAL2) for privileged actions. Never share service-role keys in the browser.`,
    roles: ["all"],
  },
  {
    id: "help-ai",
    title: "AI help assistant limits",
    category: "getting-started",
    tags: ["ai", "help", "docs"],
    summary: "Answers are grounded in Help Centre articles only.",
    body: `The in-app assistant answers from approved documentation. If the AI provider is not configured,
Growexa shows an honest Unavailable state and still offers search over the Help Centre. The
assistant must not invent features, prices, approvals, or other tenants’ data.`,
    roles: ["all"],
  },
  {
    id: "support-unavailable",
    title: "Support tickets",
    category: "getting-started",
    tags: ["support", "tickets"],
    summary: "Customer support queue is Unavailable until provisioned.",
    body: `Submitting a support ticket from Help shows Unavailable when no support_tickets schema or
inbox backend exists. Use feedback (with consent) for product input. Admins see the same honest
gated Support page — not a fake CMS ticket list.`,
    roles: ["all"],
  },
];

export type HelpSearchHit = HelpArticle & { score: number };

export function searchHelpArticles(
  query: string,
  opts?: { role?: HelpArticle["roles"][number]; limit?: number },
): HelpSearchHit[] {
  const q = query.trim().toLowerCase();
  const limit = opts?.limit ?? 20;
  const role = opts?.role;

  const scored = HELP_ARTICLES.filter((a) => {
    if (!role || role === "all") return true;
    return a.roles.includes("all") || a.roles.includes(role);
  }).map((article) => {
    if (!q) return { ...article, score: 1 };
    let score = 0;
    const hay = `${article.title} ${article.summary} ${article.body} ${article.tags.join(" ")}`.toLowerCase();
    for (const token of q.split(/\s+/).filter(Boolean)) {
      if (article.title.toLowerCase().includes(token)) score += 5;
      if (article.tags.some((t) => t.includes(token))) score += 3;
      if (article.summary.toLowerCase().includes(token)) score += 2;
      if (hay.includes(token)) score += 1;
    }
    return { ...article, score };
  });

  return scored
    .filter((h) => (q ? h.score > 0 : true))
    .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title))
    .slice(0, limit);
}

export function getHelpArticle(id: string): HelpArticle | undefined {
  return HELP_ARTICLES.find((a) => a.id === id);
}

/** Build grounded context string for AI — docs only, no fabrication. */
export function buildHelpContextForAi(query: string, limit = 4): string {
  const hits = searchHelpArticles(query, { limit });
  if (hits.length === 0) {
    return "No matching Help Centre articles. Say you do not know and suggest searching Help or sending feedback.";
  }
  return hits
    .map(
      (h, i) =>
        `### Source ${i + 1}: ${h.title} (${h.id})\n${h.summary}\n${h.body}`,
    )
    .join("\n\n");
}

export const AI_HELP_SYSTEM_PROMPT = `You are Growexa’s in-app help assistant.
Answer ONLY using the provided Help Centre source excerpts.
If the sources do not contain the answer, say you do not know and suggest Help Centre search or product feedback.
Never invent features, prices, approvals, metrics, other tenants’ data, or live integration status.
Never mention internal ticket IDs, sprint names, or Cursor instructions.
Keep answers concise and actionable.`;
