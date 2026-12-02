export const SITE_NAME = "Growexa";

export const DASHBOARD_URL =
  process.env.NEXT_PUBLIC_DASHBOARD_URL?.replace(/\/$/, "") ?? "http://localhost:3001";

export const APP_URL =
  process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ?? "http://localhost:3000";

export const loginUrl = `${DASHBOARD_URL}/login`;
export const registerUrl = `${DASHBOARD_URL}/onboarding`;

export type NavItem = {
  href: string;
  label: string;
  description?: string;
  primary?: boolean;
  external?: boolean;
};

export type NavGroup = {
  id: string;
  label: string;
  items: NavItem[];
};

/** Primary header links — product + pricing + contact; audiences via dropdown. */
export const primaryNav: NavItem[] = [
  { href: "/pricing", label: "Pricing" },
  { href: "/contact", label: "Contact" },
];

export const productNav: NavGroup = {
  id: "product",
  label: "Product",
  items: [
    {
      href: "/features",
      label: "Features",
      description: "Lead CRM, pipeline, follow-ups — what’s live vs gated",
    },
    {
      href: "/marketplace",
      label: "Marketplace",
      description: "Creator & regional media intro — waitlist only",
    },
    {
      href: "/faq",
      label: "FAQ",
      description: "Plans, integrations, cancellation — honest answers",
    },
  ],
};

export const audienceNav: NavGroup = {
  id: "solutions",
  label: "Solutions",
  items: [
    {
      href: "/for/agencies",
      label: "Agencies",
      description: "Multi-client CRM and delivery hygiene",
    },
    {
      href: "/for/businesses",
      label: "Businesses",
      description: "Capture → stage → follow up in one workspace",
    },
    {
      href: "/for/creators",
      label: "Creators",
      description: "Studio direction — soft interest list today",
    },
    {
      href: "/for/brands",
      label: "Brands",
      description: "Discovery & campaigns — waitlist until live",
    },
  ],
};

/** Secondary audience links (mobile / footer depth). */
export const secondaryNav: NavItem[] = [
  ...audienceNav.items,
  { href: "/marketplace", label: "Marketplace" },
  { href: "/about", label: "About" },
  { href: "/faq", label: "FAQ" },
  { href: "/blog", label: "Blog" },
  { href: "/resources", label: "Resources" },
];

export const footerNav = {
  product: [
    { href: "/features", label: "Features" },
    { href: "/pricing", label: "Pricing" },
    { href: "/marketplace", label: "Marketplace" },
    { href: "/faq", label: "FAQ" },
  ],
  audiences: [
    { href: "/for/agencies", label: "Agencies" },
    { href: "/for/businesses", label: "Businesses" },
    { href: "/for/creators", label: "Creators" },
    { href: "/for/brands", label: "Brands" },
  ],
  company: [
    { href: "/about", label: "About" },
    { href: "/resources", label: "Resources" },
    { href: "/contact", label: "Contact" },
    { href: "/blog", label: "Blog" },
  ],
  legal: [
    { href: "/privacy", label: "Privacy" },
    { href: "/terms", label: "Terms" },
  ],
};

/** Public indexable routes for sitemap / SEO. */
export const publicRoutes = [
  "/",
  "/features",
  "/pricing",
  "/for/agencies",
  "/for/businesses",
  "/for/creators",
  "/for/brands",
  "/marketplace",
  "/about",
  "/resources",
  "/contact",
  "/faq",
  "/blog",
  "/privacy",
  "/terms",
] as const;
