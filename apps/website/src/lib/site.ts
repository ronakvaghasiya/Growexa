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
  primary?: boolean;
  external?: boolean;
};

/** Primary header links — SITEMAP.md §3.1 (MVP-biased). */
export const primaryNav: NavItem[] = [
  { href: "/features", label: "Features" },
  { href: "/pricing", label: "Pricing" },
  { href: "/for/agencies", label: "For Agencies" },
  { href: "/for/businesses", label: "For Businesses" },
  { href: "/contact", label: "Contact" },
];

/** Secondary audience links (deferred SKUs — soft CTA only). */
export const secondaryNav: NavItem[] = [
  { href: "/for/creators", label: "For Creators" },
  { href: "/for/brands", label: "For Brands" },
  { href: "/marketplace", label: "Marketplace" },
  { href: "/about", label: "About" },
  { href: "/faq", label: "FAQ" },
  { href: "/blog", label: "Blog" },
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
