export type AudiencePage = {
  slug: "creators" | "brands" | "agencies" | "businesses";
  title: string;
  eyebrow: string;
  problem: string;
  offer: string;
  outcomes: string[];
  features: { title: string; body: string; availability: "pilot" | "planned" }[];
  ctaLabel: string;
  ctaHref: string;
  gatedNote?: string;
};

export const audiences: Record<AudiencePage["slug"], AudiencePage> = {
  agencies: {
    slug: "agencies",
    title: "Lead CRM for agencies running client work",
    eyebrow: "For Agencies",
    problem:
      "Client inquiries scatter across inboxes and sheets. Handoffs stall without a shared pipeline.",
    offer:
      "Growexa gives agencies multi-client Lead CRM: capture, stage, follow up, and report—without claiming marketplace GMV or Meta-scale automation before those modules activate.",
    outcomes: [
      "One workspace per client with hard isolation",
      "Shared stages and next actions for delivery teams",
      "Org-admin export and basic reporting counts",
    ],
    features: [
      {
        title: "Client workspaces",
        body: "Switch client context for ops without leaking prior client UI state across tenants.",
        availability: "pilot",
      },
      {
        title: "Pipeline hygiene",
        body: "Lead stages and follow-ups for inquiry work. Full campaign management ships in later product scope.",
        availability: "pilot",
      },
      {
        title: "Reporting basics",
        body: "Lead volume and stage counts from real tenant data—no fabricated dashboards.",
        availability: "pilot",
      },
    ],
    ctaLabel: "Book an agency demo",
    ctaHref: "/contact?intent=demo&segment=agency",
  },
  businesses: {
    slug: "businesses",
    title: "Lead CRM for businesses that need inquiry discipline",
    eyebrow: "For Businesses",
    problem:
      "Inbound interest dies when nobody owns the next step. Spreadsheets don’t enforce follow-ups.",
    offer:
      "Capture → qualify → assign → follow up in one workspace, with optional agency-assisted automation setup when compliance allows.",
    outcomes: [
      "Clear owners and stages on every lead",
      "Follow-up visibility for the operating team",
      "Path to paid monthly engagement from real usage",
    ],
    features: [
      {
        title: "Lead management",
        body: "Manual create, detail notes, and stage changes scoped to your organization.",
        availability: "pilot",
      },
      {
        title: "AI assistants",
        body: "Assisted drafting activates when AI Studio is enabled with keys and credits.",
        availability: "planned",
      },
      {
        title: "Messaging integrations",
        body: "WhatsApp / Instagram hooks are approval-dependent. Marked gated until cleared.",
        availability: "planned",
      },
    ],
    ctaLabel: "Book a demo",
    ctaHref: "/contact?intent=demo&segment=business",
    gatedNote: "Messaging integrations require explicit compliance approval before enablement.",
  },
  creators: {
    slug: "creators",
    title: "Creator tools in the commercial roadmap",
    eyebrow: "For Creators",
    problem:
      "Creators need content and collab tooling. Growexa’s first live commercial path is agency/business Lead CRM; creator SaaS activates next.",
    offer:
      "This page describes the intended creator direction: AI-assisted content and collaborations. Soft CTA only; features stay gated until activation.",
    outcomes: [
      "Interest list for creator access",
      "Honest labeling of live vs gated",
      "No marketplace booking promises today",
    ],
    features: [
      {
        title: "Creator workspace",
        body: "Role-flavored dashboard remains behind a feature gate.",
        availability: "planned",
      },
      {
        title: "AI content",
        body: "AI Studio is cost-gated and requires configured keys and credits.",
        availability: "planned",
      },
      {
        title: "Collaborations",
        body: "Marketplace-adjacent collabs ship with marketplace activation—not before.",
        availability: "planned",
      },
    ],
    ctaLabel: "Join creator interest list",
    ctaHref: "/contact?intent=waitlist&segment=creator",
    gatedNote: "Creator product surfaces remain feature-gated until marketplace activation.",
  },
  brands: {
    slug: "brands",
    title: "Brand discovery ships with marketplace activation",
    eyebrow: "For Brands",
    problem:
      "Brands want creator discovery and regional media booking. Those marketplaces are commercial scope—not inventable inventory today.",
    offer:
      "Today, brands benefit as clients of agencies using Growexa Lead CRM. Direct brand SKUs and booking are planned—and labeled until live.",
    outcomes: [
      "Clear gated labels on discovery and media booking",
      "No unsupported reach or audience claims",
      "Waitlist CTA for brand interest",
    ],
    features: [
      {
        title: "Creator discovery",
        body: "Search and shortlist flows belong to marketplace activation. Not live.",
        availability: "planned",
      },
      {
        title: "Regional media booking",
        body: "Future marketplace capability. No inventory or rates published here.",
        availability: "planned",
      },
      {
        title: "Campaign management",
        body: "Approvals and brand campaign shells activate with campaign product gates.",
        availability: "planned",
      },
    ],
    ctaLabel: "Join brand interest list",
    ctaHref: "/contact?intent=waitlist&segment=brand",
    gatedNote: "No reach, GMV, or listing metrics are claimed on this page.",
  },
};
