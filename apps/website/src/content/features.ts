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
      "Capture, stage, and follow up on inquiries with a tenant-scoped pipeline built for agency and business pilots.",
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
      "Creator content tooling is documented for later phases. Not part of the current paid pilot offer.",
    availability: "planned",
    href: "/for/creators",
  },
  {
    id: "automation",
    title: "Channel automation",
    description:
      "Instagram / WhatsApp automation stays approval-dependent and compliance-gated. No Meta-scale claims in MVP.",
    availability: "planned",
    href: "/features",
  },
  {
    id: "marketplace",
    title: "Marketplace",
    description:
      "Creator and regional media discovery is future scope. Public landing explains intent without live listings.",
    availability: "planned",
    href: "/marketplace",
  },
];

export const featuresPageSections = [
  {
    title: "Lead list & pipeline",
    body: "Stage leads, assign owners, and keep next actions visible. Default stages are configurable for pilot tenants.",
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
    body: "CSV export for org admins. Import paths ship with the CRM epic—not claimed live until implemented.",
    availability: "planned" as const,
  },
  {
    title: "AI Studio & marketplace",
    body: "Deferred. Shown only as planned so navigation stays honest.",
    availability: "planned" as const,
  },
];

export const availabilityLabel: Record<FeatureAvailability, string> = {
  available: "Available",
  pilot: "Pilot",
  planned: "Planned",
};
