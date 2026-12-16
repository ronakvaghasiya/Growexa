import { can, type OrgMemberRole, type Permission, type Principal, type SelfServeRole } from "@growexa/auth";
import { FEATURE_FLAGS, isFeatureEnabled } from "./feature-flags";

export type NavSection =
  | "workspace"
  | "crm"
  | "agency"
  | "growth"
  | "creator"
  | "brand"
  | "account";

export const NAV_SECTION_ORDER: NavSection[] = [
  "workspace",
  "crm",
  "agency",
  "growth",
  "creator",
  "brand",
  "account",
];

export const NAV_SECTION_LABELS: Record<NavSection, string> = {
  workspace: "Workspace",
  crm: "CRM",
  agency: "Agency",
  growth: "Growth",
  creator: "Creator",
  brand: "Brand",
  account: "Account",
};

export type NavItem = {
  id: string;
  label: string;
  href: string;
  section: NavSection;
  /** Permission required to show + server-allow */
  permission?: Permission;
  /** Hide unless feature flag is on; when off, may still show as gated */
  feature?: keyof typeof FEATURE_FLAGS;
  /** Show locked affordance when feature is off */
  gatedWhenDisabled?: boolean;
  /** Only for these org types */
  orgTypes?: SelfServeRole[];
  /** Exclude these org types */
  excludeOrgTypes?: SelfServeRole[];
};

const AGENCY_BUSINESS: SelfServeRole[] = ["agency", "business"];

/** Primary sidebar inventory — filtered by membership + flags. */
export const DASHBOARD_NAV: NavItem[] = [
  {
    id: "overview",
    label: "Overview",
    href: "/app",
    section: "workspace",
    orgTypes: AGENCY_BUSINESS,
  },
  {
    id: "leads",
    label: "Leads",
    href: "/app/leads",
    section: "crm",
    permission: "leads:read",
    orgTypes: AGENCY_BUSINESS,
    feature: "leadCrmLive",
    gatedWhenDisabled: true,
  },
  {
    id: "pipeline",
    label: "Pipeline",
    href: "/app/pipeline",
    section: "crm",
    permission: "leads:read",
    orgTypes: AGENCY_BUSINESS,
    feature: "leadCrmLive",
    gatedWhenDisabled: true,
  },
  {
    id: "follow-ups",
    label: "Follow-ups",
    href: "/app/follow-ups",
    section: "crm",
    permission: "leads:read",
    orgTypes: AGENCY_BUSINESS,
    feature: "leadCrmLive",
    gatedWhenDisabled: true,
  },
  {
    id: "agents",
    label: "AI Agents",
    href: "/app/agents",
    section: "growth",
    permission: "org:manage",
    orgTypes: AGENCY_BUSINESS,
    feature: "aiAgentsLive",
    gatedWhenDisabled: true,
  },
  {
    id: "automation",
    label: "Automation",
    href: "/app/automation",
    section: "growth",
    permission: "org:manage",
    orgTypes: AGENCY_BUSINESS,
    feature: "leadCrmLive",
    gatedWhenDisabled: true,
  },
  {
    id: "automation-builder",
    label: "Workflow builder",
    href: "/app/automation/builder",
    section: "growth",
    permission: "org:manage",
    orgTypes: AGENCY_BUSINESS,
    feature: "nativeWorkflowBuilderLive",
    gatedWhenDisabled: true,
  },
  {
    id: "automation-templates",
    label: "Workflow templates",
    href: "/app/automation/templates",
    section: "growth",
    permission: "org:manage",
    orgTypes: AGENCY_BUSINESS,
    feature: "nativeWorkflowBuilderLive",
    gatedWhenDisabled: true,
  },
  {
    id: "automation-inbox",
    label: "Simulated inbox",
    href: "/app/automation/inbox",
    section: "growth",
    permission: "org:manage",
    orgTypes: AGENCY_BUSINESS,
    feature: "simulatedUnifiedInboxLive",
    gatedWhenDisabled: true,
  },
  {
    id: "integrations",
    label: "Integrations",
    href: "/app/integrations",
    section: "workspace",
    permission: "org:manage",
    orgTypes: AGENCY_BUSINESS,
  },
  {
    id: "reports",
    label: "Reports",
    href: "/app/reports",
    section: "growth",
    permission: "org:manage",
    orgTypes: AGENCY_BUSINESS,
    feature: "analyticsLive",
    gatedWhenDisabled: true,
  },
  {
    id: "analytics",
    label: "Analytics",
    href: "/app/analytics",
    section: "growth",
    permission: "org:manage",
    orgTypes: AGENCY_BUSINESS,
    feature: "analyticsLive",
    gatedWhenDisabled: true,
  },
  {
    id: "clients",
    label: "Clients",
    href: "/app/clients",
    section: "agency",
    permission: "org:manage",
    orgTypes: ["agency"],
    feature: "agencyClientsLive",
    gatedWhenDisabled: true,
  },
  {
    id: "agency-dashboard",
    label: "Multi-client",
    href: "/app/agency/dashboard",
    section: "agency",
    permission: "org:manage",
    orgTypes: ["agency"],
    feature: "agencyClientsLive",
    gatedWhenDisabled: true,
  },
  {
    id: "agency-team",
    label: "Team",
    href: "/app/agency/team",
    section: "agency",
    permission: "org:manage",
    orgTypes: ["agency"],
    feature: "agencyClientsLive",
    gatedWhenDisabled: true,
  },
  {
    id: "agency-tasks",
    label: "Tasks",
    href: "/app/agency/tasks",
    section: "agency",
    permission: "org:manage",
    orgTypes: ["agency"],
    feature: "agencyClientsLive",
    gatedWhenDisabled: true,
  },
  {
    id: "agency-approvals",
    label: "Approvals",
    href: "/app/agency/approvals",
    section: "agency",
    permission: "org:manage",
    orgTypes: ["agency"],
    feature: "agencyClientsLive",
    gatedWhenDisabled: true,
  },
  {
    id: "agency-reports",
    label: "Client reports",
    href: "/app/agency/reports",
    section: "agency",
    permission: "org:manage",
    orgTypes: ["agency"],
    feature: "agencyClientsLive",
    gatedWhenDisabled: true,
  },
  {
    id: "agency-branding",
    label: "Branding",
    href: "/app/agency/branding",
    section: "agency",
    permission: "org:manage",
    orgTypes: ["agency"],
    feature: "agencyClientsLive",
    gatedWhenDisabled: true,
  },
  {
    id: "agency-settings",
    label: "Agency settings",
    href: "/app/agency/settings",
    section: "agency",
    permission: "org:manage",
    orgTypes: ["agency"],
    feature: "agencyClientsLive",
    gatedWhenDisabled: true,
  },
  {
    id: "agency-regional-media",
    label: "Regional media",
    href: "/app/regional-media",
    section: "growth",
    permission: "org:manage",
    orgTypes: AGENCY_BUSINESS,
    feature: "regionalMediaReadsLive",
    gatedWhenDisabled: true,
  },
  {
    id: "media-owner",
    label: "My media pages",
    href: "/app/media",
    section: "growth",
    orgTypes: AGENCY_BUSINESS,
    feature: "regionalMediaReadsLive",
    gatedWhenDisabled: true,
  },
  {
    id: "creator-overview",
    label: "Overview",
    href: "/app/creator",
    section: "workspace",
    orgTypes: ["creator"],
  },
  {
    id: "creator-studio",
    label: "AI Studio",
    href: "/app/creator/studio",
    section: "creator",
    orgTypes: ["creator"],
    permission: "studio:read",
    feature: "aiStudioLive",
    gatedWhenDisabled: true,
  },
  {
    id: "creator-profile",
    label: "Marketplace profile",
    href: "/app/creator/profile",
    section: "creator",
    orgTypes: ["creator"],
    feature: "marketplaceReadsLive",
    gatedWhenDisabled: true,
  },
  {
    id: "creator-services",
    label: "Services",
    href: "/app/creator/services",
    section: "creator",
    orgTypes: ["creator"],
    feature: "marketplaceReadsLive",
    gatedWhenDisabled: true,
  },
  {
    id: "creator-media-kit",
    label: "Media kit",
    href: "/app/creator/media-kit",
    section: "creator",
    orgTypes: ["creator"],
    feature: "marketplaceReadsLive",
    gatedWhenDisabled: true,
  },
  {
    id: "creator-rate-calc",
    label: "Rate calculator",
    href: "/app/creator/tools/rate-calculator",
    section: "creator",
    orgTypes: ["creator"],
    feature: "creatorToolsLive",
    gatedWhenDisabled: true,
  },
  {
    id: "creator-ig-health",
    label: "IG health",
    href: "/app/creator/tools/ig-health",
    section: "creator",
    orgTypes: ["creator"],
    feature: "creatorToolsLive",
    gatedWhenDisabled: true,
  },
  {
    id: "creator-invoices",
    label: "Invoices",
    href: "/app/creator/tools/invoices",
    section: "creator",
    orgTypes: ["creator"],
    feature: "creatorToolsLive",
    gatedWhenDisabled: true,
  },
  {
    id: "creator-contracts",
    label: "Contracts",
    href: "/app/creator/tools/contracts",
    section: "creator",
    orgTypes: ["creator"],
    feature: "creatorToolsLive",
    gatedWhenDisabled: true,
  },
  {
    id: "creator-referrals",
    label: "Referrals",
    href: "/app/creator/tools/referrals",
    section: "creator",
    orgTypes: ["creator"],
    feature: "creatorToolsLive",
    gatedWhenDisabled: true,
  },
  {
    id: "creator-earnings",
    label: "Earnings",
    href: "/app/creator/earnings",
    section: "creator",
    orgTypes: ["creator"],
    feature: "marketplaceReadsLive",
    gatedWhenDisabled: true,
  },
  {
    id: "creator-collabs",
    label: "Collaborations",
    href: "/app/creator/collabs",
    section: "creator",
    orgTypes: ["creator"],
    feature: "marketplaceReadsLive",
    gatedWhenDisabled: true,
  },
  {
    id: "creator-campaigns",
    label: "Campaign invites",
    href: "/app/creator/campaigns",
    section: "creator",
    orgTypes: ["creator"],
    feature: "campaignsReadsLive",
    gatedWhenDisabled: true,
  },
  {
    id: "creator-automation",
    label: "Automation",
    href: "/app/creator/automation",
    section: "creator",
    orgTypes: ["creator"],
    feature: "creatorLive",
    gatedWhenDisabled: true,
  },
  {
    id: "creator-analytics",
    label: "Analytics",
    href: "/app/creator/analytics",
    section: "creator",
    orgTypes: ["creator"],
    feature: "analyticsLive",
    gatedWhenDisabled: true,
  },
  {
    id: "brand-overview",
    label: "Overview",
    href: "/app/brand",
    section: "workspace",
    orgTypes: ["brand"],
  },
  {
    id: "brand-campaigns",
    label: "Campaigns",
    href: "/app/brand/campaigns",
    section: "brand",
    orgTypes: ["brand"],
    feature: "campaignsReadsLive",
    gatedWhenDisabled: true,
  },
  {
    id: "brand-discover",
    label: "Discover",
    href: "/app/brand/creators",
    section: "brand",
    orgTypes: ["brand"],
    feature: "marketplaceReadsLive",
    gatedWhenDisabled: true,
  },
  {
    id: "brand-shortlist",
    label: "Shortlist",
    href: "/app/brand/shortlist",
    section: "brand",
    orgTypes: ["brand"],
    feature: "marketplaceReadsLive",
    gatedWhenDisabled: true,
  },
  {
    id: "brand-regional-media",
    label: "Regional media",
    href: "/app/brand/regional-media",
    section: "brand",
    orgTypes: ["brand"],
    feature: "regionalMediaReadsLive",
    gatedWhenDisabled: true,
  },
  {
    id: "brand-media",
    label: "Media",
    href: "/app/brand/media",
    section: "brand",
    orgTypes: ["brand"],
    feature: "regionalMediaReadsLive",
    gatedWhenDisabled: true,
  },
  {
    id: "brand-approvals",
    label: "Approvals",
    href: "/app/brand/approvals",
    section: "brand",
    orgTypes: ["brand"],
    feature: "brandLive",
    gatedWhenDisabled: true,
  },
  {
    id: "brand-analytics",
    label: "Analytics",
    href: "/app/brand/analytics",
    section: "brand",
    orgTypes: ["brand"],
    feature: "analyticsLive",
    gatedWhenDisabled: true,
  },
  {
    id: "help",
    label: "Help Centre",
    href: "/app/help",
    section: "account",
  },
  {
    id: "settings",
    label: "Settings",
    href: "/app/settings/profile",
    section: "account",
  },
];

export type VisibleNavItem = NavItem & { locked: boolean };

export function buildPrincipal(input: {
  orgRole: OrgMemberRole | null;
  selfServeRole: SelfServeRole | null;
  emailVerified: boolean;
}): Principal {
  return {
    kind: "user",
    orgRole: input.orgRole,
    selfServeRole: input.selfServeRole,
    platformRole: null,
    emailVerified: input.emailVerified,
    mfaAal: null,
  };
}

export function filterNavForWorkspace(input: {
  orgType: SelfServeRole;
  orgRole: OrgMemberRole;
  emailVerified: boolean;
}): VisibleNavItem[] {
  const principal = buildPrincipal({
    orgRole: input.orgRole,
    selfServeRole: input.orgType,
    emailVerified: input.emailVerified,
  });

  return DASHBOARD_NAV.flatMap((item) => {
    if (item.orgTypes && !item.orgTypes.includes(input.orgType)) return [];
    if (item.excludeOrgTypes?.includes(input.orgType)) return [];
    if (item.permission && !can(principal, item.permission)) return [];

    const locked = Boolean(item.feature && !isFeatureEnabled(item.feature));
    if (locked && !item.gatedWhenDisabled && item.feature) return [];

    return [{ ...item, locked }];
  });
}

export function groupNavBySection(items: VisibleNavItem[]): Array<{
  section: NavSection;
  label: string;
  items: VisibleNavItem[];
}> {
  return NAV_SECTION_ORDER.flatMap((section) => {
    const sectionItems = items.filter((item) => item.section === section);
    if (sectionItems.length === 0) return [];
    return [{ section, label: NAV_SECTION_LABELS[section], items: sectionItems }];
  });
}

/** Server-side route gate — deny paths the role must not reach. */
export function canAccessPath(
  pathname: string,
  ctx: { orgType: SelfServeRole; orgRole: OrgMemberRole; emailVerified: boolean },
): boolean {
  const principal = buildPrincipal({
    orgRole: ctx.orgRole,
    selfServeRole: ctx.orgType,
    emailVerified: ctx.emailVerified,
  });

  if (pathname.startsWith("/app/creator")) {
    return ctx.orgType === "creator";
  }
  if (pathname.startsWith("/app/brand")) {
    return ctx.orgType === "brand";
  }
  if (pathname.startsWith("/app/media")) {
    return ctx.orgType === "agency" || ctx.orgType === "business";
  }
  if (pathname.startsWith("/app/regional-media")) {
    return (
      (ctx.orgType === "agency" || ctx.orgType === "business") && can(principal, "org:manage")
    );
  }
  if (pathname.startsWith("/app/clients") || pathname.startsWith("/app/agency")) {
    return ctx.orgType === "agency" && can(principal, "org:manage");
  }
  if (
    pathname.startsWith("/app/leads") ||
    pathname.startsWith("/app/pipeline") ||
    pathname.startsWith("/app/follow-ups")
  ) {
    return (
      (ctx.orgType === "agency" || ctx.orgType === "business") && can(principal, "leads:read")
    );
  }
  if (
    pathname.startsWith("/app/automation") ||
    pathname.startsWith("/app/reports") ||
    pathname.startsWith("/app/analytics")
  ) {
    return (
      (ctx.orgType === "agency" || ctx.orgType === "business") && can(principal, "org:manage")
    );
  }
  if (
    pathname.startsWith("/app/settings") ||
    pathname === "/app/notifications" ||
    pathname.startsWith("/app/help")
  ) {
    return true;
  }
  if (pathname === "/app" || pathname === "/app/") {
    // All org types may hit /app; creator/brand bounce to role home in requireDashboardWorkspace.
    return true;
  }
  return true;
}
