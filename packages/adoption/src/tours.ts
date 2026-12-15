/**
 * Role-specific spotlight tour definitions.
 * Selectors must match `data-tour` attributes on real dashboard/admin chrome.
 * Media partner maps to authorized media surfaces (no separate org_type enum).
 */

export type TourPersona =
  | "creator"
  | "brand"
  | "business"
  | "agency"
  | "media_partner"
  | "platform_admin";

export type TourStepDef = {
  id: string;
  /** CSS selector — prefer `[data-tour="…"]` */
  element: string;
  title: string;
  description: string;
  /** Optional path hint for multi-route resume */
  pathHint?: string;
};

export type TourDef = {
  persona: TourPersona;
  label: string;
  steps: TourStepDef[];
};

const SHELL_SIDEBAR: TourStepDef = {
  id: "sidebar",
  element: '[data-tour="sidebar"]',
  title: "Navigation",
  description: "Jump between modules permitted for this workspace. Gated items stay labeled until live.",
};

const SHELL_HEADER: TourStepDef = {
  id: "header",
  element: '[data-tour="header"]',
  title: "Workspace header",
  description: "Switch workspaces, theme, notifications, and profile — scoped to your membership.",
};

const SHELL_CHECKLIST: TourStepDef = {
  id: "checklist",
  element: '[data-tour="checklist"]',
  title: "Getting started",
  description: "Checklist items complete only when real actions exist in your tenant — never dummy progress.",
};

const SHELL_HELP: TourStepDef = {
  id: "help",
  element: '[data-tour="help"]',
  title: "Help Centre",
  description: "Search docs, tutorials, What’s New, and feedback. Support tickets stay honest when unavailable.",
};

export const TOURS: Record<TourPersona, TourDef> = {
  agency: {
    persona: "agency",
    label: "Agency quick tour",
    steps: [
      SHELL_SIDEBAR,
      SHELL_HEADER,
      {
        id: "overview",
        element: '[data-tour="nav-overview"]',
        title: "Agency overview",
        description: "Client workspace shortcuts and CRM entry points for this agency tenant.",
        pathHint: "/app",
      },
      {
        id: "leads",
        element: '[data-tour="nav-leads"]',
        title: "Leads",
        description: "Tenant-scoped CRM. Empty means empty — no fabricated pipelines.",
        pathHint: "/app/leads",
      },
      {
        id: "clients",
        element: '[data-tour="nav-clients"]',
        title: "Clients",
        description: "Explicit agency↔client links only. Cross-tenant aggregation is blocked.",
        pathHint: "/app/clients",
      },
      SHELL_CHECKLIST,
      SHELL_HELP,
    ],
  },
  business: {
    persona: "business",
    label: "Business quick tour",
    steps: [
      SHELL_SIDEBAR,
      SHELL_HEADER,
      {
        id: "overview",
        element: '[data-tour="nav-overview"]',
        title: "Business overview",
        description: "Lead CRM and automation shortcuts for your business workspace.",
        pathHint: "/app",
      },
      {
        id: "leads",
        element: '[data-tour="nav-leads"]',
        title: "Leads",
        description: "Create and manage real leads. Counts reflect database rows only.",
        pathHint: "/app/leads",
      },
      {
        id: "automation",
        element: '[data-tour="nav-automation"]',
        title: "Automation",
        description: "Instagram and WhatsApp stay fail-closed until Meta approvals land.",
        pathHint: "/app/automation",
      },
      SHELL_CHECKLIST,
      SHELL_HELP,
    ],
  },
  brand: {
    persona: "brand",
    label: "Brand quick tour",
    steps: [
      SHELL_SIDEBAR,
      SHELL_HEADER,
      {
        id: "brand-home",
        element: '[data-tour="nav-brand-overview"]',
        title: "Brand overview",
        description: "Campaign and discovery modules remain gated until marketplace/campaigns go live.",
        pathHint: "/app/brand",
      },
      {
        id: "campaigns",
        element: '[data-tour="nav-brand-campaigns"]',
        title: "Campaigns",
        description: "Honest Unavailable / Gated states — no fabricated campaign metrics.",
        pathHint: "/app/brand/campaigns",
      },
      SHELL_CHECKLIST,
      SHELL_HELP,
    ],
  },
  creator: {
    persona: "creator",
    label: "Creator quick tour",
    steps: [
      SHELL_SIDEBAR,
      SHELL_HEADER,
      {
        id: "creator-home",
        element: '[data-tour="nav-creator-overview"]',
        title: "Creator overview",
        description: "Your home for AI Studio and marketplace profile when those modules are live.",
        pathHint: "/app/creator",
      },
      {
        id: "studio",
        element: '[data-tour="nav-creator-studio"]',
        title: "AI Studio",
        description: "Generation requires a configured AI provider. Without it, tools stay Unavailable.",
        pathHint: "/app/creator/studio",
      },
      SHELL_CHECKLIST,
      SHELL_HELP,
    ],
  },
  media_partner: {
    persona: "media_partner",
    label: "Media partner quick tour",
    steps: [
      SHELL_SIDEBAR,
      SHELL_HEADER,
      {
        id: "media",
        element: '[data-tour="nav-media-owner"]',
        title: "Media pages",
        description:
          "Authorized media-owner surface. Directory and bookings stay Unavailable until regional media is approved.",
        pathHint: "/app/media",
      },
      {
        id: "regional",
        element: '[data-tour="nav-agency-regional-media"]',
        title: "Regional media",
        description: "Booking and directory flows fail closed without provider approval.",
        pathHint: "/app/regional-media",
      },
      SHELL_CHECKLIST,
      SHELL_HELP,
    ],
  },
  platform_admin: {
    persona: "platform_admin",
    label: "Super Admin quick tour",
    steps: [
      {
        id: "admin-sidebar",
        element: '[data-tour="admin-sidebar"]',
        title: "Admin navigation",
        description: "Permission-filtered sections. Gated modules stay labeled — never invent CMS or support queues.",
      },
      {
        id: "admin-header",
        element: '[data-tour="admin-header"]',
        title: "Admin header",
        description: "Operator identity and MFA-gated privileged actions.",
      },
      {
        id: "users",
        element: '[data-tour="nav-users"]',
        title: "Users",
        description: "Real profiles and onboarding timestamps — activation tracking uses verified rows.",
        pathHint: "/admin/users",
      },
      {
        id: "orgs",
        element: '[data-tour="nav-orgs"]',
        title: "Organizations",
        description: "Tenant roster with org type and status filters.",
        pathHint: "/admin/orgs",
      },
      {
        id: "settings",
        element: '[data-tour="nav-settings"]',
        title: "Provider checklist",
        description: "Meta / Razorpay / marketplace stay fail-closed until approvals are recorded.",
        pathHint: "/admin/settings",
      },
      {
        id: "activation",
        element: '[data-tour="nav-activation"]',
        title: "Activation",
        description: "Onboarding and tour completion from persisted adoption progress — no dummy metrics.",
        pathHint: "/admin/activation",
      },
      {
        id: "admin-help",
        element: '[data-tour="admin-help"]',
        title: "Admin help",
        description: "Operator docs and What’s New for the control plane.",
      },
    ],
  },
};

export function resolveTourPersona(input: {
  orgType?: "agency" | "business" | "brand" | "creator" | null;
  isPlatformAdmin?: boolean;
  preferMediaPartner?: boolean;
}): TourPersona {
  if (input.isPlatformAdmin) return "platform_admin";
  if (input.preferMediaPartner) return "media_partner";
  if (input.orgType === "agency") return "agency";
  if (input.orgType === "business") return "business";
  if (input.orgType === "brand") return "brand";
  if (input.orgType === "creator") return "creator";
  return "business";
}

/** Drop steps whose targets are not in the permitted nav id set (when provided). */
export function filterTourSteps(
  tour: TourDef,
  opts?: { allowedNavIds?: Set<string>; requireElementsPresent?: boolean },
): TourStepDef[] {
  if (!opts?.allowedNavIds) return tour.steps;
  return tour.steps.filter((step) => {
    const navMatch = step.element.match(/data-tour="nav-([^"]+)"/);
    if (!navMatch) return true;
    const navId = navMatch[1];
    if (!navId) return true;
    // admin- prefixed ids
    if (navId.startsWith("admin-")) return true;
    return opts.allowedNavIds!.has(navId) || opts.allowedNavIds!.has(navId.replace(/^brand-/, "brand-").replace(/^creator-/, "creator-"));
  });
}

/** Simpler filter: keep shell steps + steps whose nav id is in allowed set. */
export function filterTourForNav(tour: TourDef, visibleNavIds: string[]): TourStepDef[] {
  const allowed = new Set(visibleNavIds);
  return tour.steps.filter((step) => {
    const m = step.element.match(/\[data-tour="nav-([^"]+)"\]/);
    if (!m?.[1]) return true;
    return allowed.has(m[1]);
  });
}
