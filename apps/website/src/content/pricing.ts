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
  /**
   * When false, UI must not treat amount as a live checkout price.
   * Approved DB amounts may set display strings; checkout still gated separately.
   */
  pricesApproved: boolean;
  monthlyDisplay: string;
  yearlyDisplay: string;
  limits: string[];
  notes: string[];
  ctaHref: string;
  ctaLabel: string;
  highlighted?: boolean;
};

export const pricingDisclaimer =
  "Draft catalog — list prices are not founder/CA approved. Inquiry only; no live checkout or invented INR amounts.";

/** True only after GROWEXA_PRICES_APPROVED + founder lock — keep false in content until then. */
export const publicPricesApproved = false as const;

export const pricingPlans: PricingPlan[] = [
  {
    id: "agency-crm",
    name: "Agency Lead CRM",
    segment: "agency",
    summary: "Setup, import guidance, training, and ongoing ops review for multi-client delivery.",
    pricesApproved: false,
    monthlyDisplay: "On inquiry",
    yearlyDisplay: "On inquiry",
    limits: [
      "Engagement scoped in SOW",
      "Tenant + client workspace isolation",
      "Lead volume agreed per engagement",
    ],
    notes: ["Taxes / GST called out on quote", "Usage meters finalized at contracting"],
    ctaHref: "/contact?intent=demo&segment=agency",
    ctaLabel: "Request pricing",
    highlighted: true,
  },
  {
    id: "business-crm",
    name: "Business Lead CRM",
    segment: "business",
    summary: "Inquiry tracking, pipeline stages, and follow-ups for a single business org.",
    pricesApproved: false,
    monthlyDisplay: "On inquiry",
    yearlyDisplay: "On inquiry",
    limits: [
      "One organization",
      "Seat count agreed at contracting",
      "Messaging integrations approval-dependent",
    ],
    notes: ["No Meta-scale automation promises", "Pass-through API fees invoiced separately if enabled"],
    ctaHref: "/contact?intent=demo&segment=business",
    ctaLabel: "Request pricing",
  },
  {
    id: "creator-saas",
    name: "Creator (upcoming)",
    segment: "creator",
    summary: "Creator SKUs stay gated until product activation. Soft interest only—no marketplace GMV pricing.",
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
    name: "Brand (upcoming)",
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
