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
      "Growexa’s pilot centers on multi-client Lead CRM: capture, stage, follow up, and report—without claiming marketplace GMV or Meta-scale automation.",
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
        title: "Campaign-style ops hygiene",
        body: "Lead stages and follow-ups for inquiry work. Full campaign management product is later scope.",
        availability: "pilot",
      },
      {
        title: "Reporting basics",
        body: "Lead volume and stage counts—no fabricated dashboards or vanity metrics.",
        availability: "pilot",
      },
    ],
    ctaLabel: "Request agency pilot",
    ctaHref: "/contact?intent=pilot&segment=agency",
  },
  businesses: {
    slug: "businesses",
    title: "Lead CRM for businesses that need inquiry discipline",
    eyebrow: "For Businesses",
    problem:
      "Inbound interest dies when nobody owns the next step. Spreadsheets don’t enforce follow-ups.",
    offer:
      "A Lead CRM pilot for capture → qualify → assign → follow up, with optional agency-assisted automation setup when compliance allows.",
    outcomes: [
      "Clear owners and stages on every lead",
      "Follow-up visibility for the operating team",
      "Path to paid monthly engagement after pilot learning",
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
        body: "WhatsApp / Instagram hooks are approval-dependent. Marked planned until cleared.",
        availability: "planned",
      },
    ],
    ctaLabel: "Request a demo",
    ctaHref: "/contact?intent=demo&segment=business",
    gatedNote: "Messaging integrations require explicit compliance approval before enablement.",
  },
  creators: {
    slug: "creators",
    title: "Creator tools after the pilot path",
    eyebrow: "For Creators",
    problem:
      "Creators need content and collab tooling—but Growexa’s first paid path is agency Lead CRM, not creator SaaS.",
    offer:
      "This page describes the intended creator direction: AI-assisted content and collaborations. Soft CTA only; features stay gated.",
    outcomes: [
      "Interest list for post-pilot creator access",
      "Honest labeling of planned vs live",
      "No marketplace booking promises today",
    ],
    features: [
      {
        title: "Creator workspace",
        body: "Role-flavored dashboard is deferred behind a feature gate.",
        availability: "planned",
      },
      {
        title: "AI content",
        body: "AI Studio is cost-gated and requires configured keys and credits.",
        availability: "planned",
      },
      {
        title: "Collaborations",
        body: "Marketplace-adjacent collabs ship with marketplace epics—not now.",
        availability: "planned",
      },
    ],
    ctaLabel: "Join creator interest list",
    ctaHref: "/contact?intent=waitlist&segment=creator",
    gatedNote: "Creator product surfaces remain feature-gated until marketplace activation.",
  },
  brands: {
    slug: "brands",
    title: "Brand discovery stays downstream of agency pilots",
    eyebrow: "For Brands",
    problem:
      "Brands want creator discovery and regional media booking. Those marketplaces are future scope.",
    offer:
      "Today, brands benefit as clients of agencies using Growexa Lead CRM. Direct brand SKUs and booking are planned—not live.",
    outcomes: [
      "Clear “planned” labels on discovery and media booking",
      "No unsupported reach or audience claims",
      "Waitlist CTA for brand interest",
    ],
    features: [
      {
        title: "Creator discovery",
        body: "Search and shortlist flows belong to marketplace epics. Not live.",
        availability: "planned",
      },
      {
        title: "Regional media booking",
        body: "Future marketplace capability. No inventory or rates published here.",
        availability: "planned",
      },
      {
        title: "Campaign management",
        body: "Approvals and brand campaign shells are deferred.",
        availability: "planned",
      },
    ],
    ctaLabel: "Join brand interest list",
    ctaHref: "/contact?intent=waitlist&segment=brand",
    gatedNote: "No reach, GMV, or listing metrics are claimed on this page.",
  },
};
