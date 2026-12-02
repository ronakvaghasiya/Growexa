export type FeatureAvailability = "available" | "pilot" | "planned";

export type FeatureCard = {
  id: string;
  title: string;
  description: string;
  availability: FeatureAvailability;
  href?: string;
};

export const homepageFeatures: FeatureCard[] = [
  {
    id: "lead-crm",
    title: "Lead CRM",
    description:
      "Capture, stage, and follow up on inquiries with a tenant-scoped pipeline for agencies and businesses.",
    availability: "pilot",
    href: "/features",
  },
  {
    id: "agency-ops",
    title: "Agency delivery",
    description:
      "Multi-client workspaces, reporting basics, and ops hygiene for agencies running Lead CRM for clients.",
    availability: "pilot",
    href: "/for/agencies",
  },
  {
    id: "ai-studio",
    title: "AI Studio",
    description:
      "Creator content tooling for briefs, captions, and calendars. Live generation requires API keys and credits.",
    availability: "planned",
    href: "/for/creators",
  },
  {
    id: "automation",
    title: "Channel automation",
    description:
      "Instagram / WhatsApp automation stays approval-dependent and compliance-gated until Meta App Review clears.",
    availability: "planned",
    href: "/features",
  },
  {
    id: "marketplace",
    title: "Marketplace",
    description:
      "Creator and regional media discovery ship in product scope; live listings stay empty until marketplace activation.",
    availability: "planned",
    href: "/marketplace",
  },
];

export const featuresPageSections = [
  {
    title: "Lead list & pipeline",
    body: "Stage leads, assign owners, and keep next actions visible. Default stages are configurable per tenant.",
    availability: "pilot" as const,
  },
  {
    title: "Follow-ups",
    body: "Due actions and reminders for the people running the CRM—not invented SLAs or fake conversion rates.",
    availability: "pilot" as const,
  },
  {
    title: "Agency multi-client workspaces",
    body: "Switch client context without mixing tenant data. Workspace isolation is a hard product rule.",
    availability: "pilot" as const,
  },
  {
    title: "Import / export",
    body: "CSV export for org admins. Import paths ship with CRM depth—not claimed complete until verified live.",
    availability: "planned" as const,
  },
  {
    title: "AI Studio & marketplace",
    body: "In final product scope; live flips require keys, approvals, and honest empty states until then.",
    availability: "planned" as const,
  },
  {
    title: "Instagram & WhatsApp automation",
    body: "OAuth, rules, and inbox shells exist. Live send stays fail-closed until Meta App Review and credentials clear.",
    availability: "planned" as const,
  },
];

export const availabilityLabel: Record<FeatureAvailability, string> = {
  available: "Available",
  pilot: "Live",
  planned: "Approval-gated",
};
