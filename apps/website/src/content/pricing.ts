/**
 * Pricing config — intentionally without approved INR list prices.
 * Source of truth until founder + CA approval: inquiry CTA only.
 * See docs/BUSINESS_RULES.md (all figures unvalidated) and SITEMAP.md.
 */

export type BillingPeriod = "monthly" | "yearly";

export type PricingPlan = {
  id: string;
  name: string;
  segment: "creator" | "brand" | "agency" | "business" | "service";
  summary: string;
  /** When false, UI must show inquiry CTA — never invent amounts. */
  pricesApproved: false;
  monthlyDisplay: "On inquiry";
  yearlyDisplay: "On inquiry";
  limits: string[];
  notes: string[];
  ctaHref: string;
  ctaLabel: string;
  highlighted?: boolean;
};

export const pricingDisclaimer =
  "Published list prices are pending founder approval and CA review of GST treatment. No live checkout until billing is ready.";

export const pricingPlans: PricingPlan[] = [
  {
    id: "agency-pilot",
    name: "Agency Lead CRM Pilot",
    segment: "agency",
    summary: "Setup, import guidance, training, and weekly review for agency multi-client delivery.",
    pricesApproved: false,
    monthlyDisplay: "On inquiry",
    yearlyDisplay: "On inquiry",
    limits: ["Pilot duration scoped in SOW", "Tenant + client workspace isolation", "Lead volume agreed per engagement"],
    notes: ["Taxes / GST called out on quote", "Usage meters finalized at contracting"],
    ctaHref: "/contact?intent=pilot&segment=agency",
    ctaLabel: "Request pilot pricing",
    highlighted: true,
  },
  {
    id: "business-pilot",
    name: "Business Lead CRM Pilot",
    segment: "business",
    summary: "Inquiry tracking, pipeline stages, and follow-ups for a single business org.",
    pricesApproved: false,
    monthlyDisplay: "On inquiry",
    yearlyDisplay: "On inquiry",
    limits: ["One organization", "Seat count agreed in pilot", "Messaging integrations approval-dependent"],
    notes: ["No Meta-scale automation promises", "Pass-through API fees invoiced separately if enabled"],
    ctaHref: "/contact?intent=pilot&segment=business",
    ctaLabel: "Request pilot pricing",
  },
  {
    id: "creator-saas",
    name: "Creator (future SaaS)",
    segment: "creator",
    summary: "Creator SKUs are gated until post-pilot. Soft interest only—no marketplace GMV pricing.",
    pricesApproved: false,
    monthlyDisplay: "On inquiry",
    yearlyDisplay: "On inquiry",
    limits: ["Feature-gated until approved", "AI Studio requires keys + credits"],
    notes: ["Activates after feature and provider gates"],
    ctaHref: "/contact?intent=waitlist&segment=creator",
    ctaLabel: "Join interest list",
  },
  {
    id: "brand-saas",
    name: "Brand (future SaaS)",
    segment: "brand",
    summary: "Brand discovery and campaign tools remain deferred. Brands may appear as agency clients today.",
    pricesApproved: false,
    monthlyDisplay: "On inquiry",
    yearlyDisplay: "On inquiry",
    limits: ["Deferred SKU", "No invented reach metrics"],
    notes: ["Marketplace booking not live"],
    ctaHref: "/contact?intent=waitlist&segment=brand",
    ctaLabel: "Join interest list",
  },
  {
    id: "services",
    name: "Implementation & retainer",
    segment: "service",
    summary: "Agency services for custom fields, light automation setup, and ongoing CRM hygiene.",
    pricesApproved: false,
    monthlyDisplay: "On inquiry",
    yearlyDisplay: "On inquiry",
    limits: ["Scoped by SOW", "Automation on client/agency-owned instances when approved"],
    notes: ["Separate from any future SaaS subscription"],
    ctaHref: "/contact?intent=services&segment=agency",
    ctaLabel: "Request a quote",
  },
];
