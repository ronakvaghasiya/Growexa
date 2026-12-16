import { canAdmin, type AdminPermission, type PlatformAdminRole } from "@growexa/auth";
import { ADMIN_FEATURE_FLAGS, type AdminFeatureFlag } from "./feature-flags";

export type AdminNavItem = {
  id: string;
  label: string;
  href: string;
  permission: AdminPermission;
  feature?: AdminFeatureFlag;
  gatedWhenDisabled?: boolean;
  section: "core" | "ops" | "commerce" | "system";
};

export type VisibleAdminNavItem = AdminNavItem & { locked: boolean };

export const ADMIN_NAV: AdminNavItem[] = [
  { id: "overview", label: "Overview", href: "/admin", permission: "admin:access", section: "core" },
  { id: "users", label: "Users", href: "/admin/users", permission: "admin:users:read", section: "core" },
  { id: "orgs", label: "Organizations", href: "/admin/orgs", permission: "admin:orgs:read", section: "core" },
  { id: "agencies", label: "Agencies", href: "/admin/agencies", permission: "admin:agencies:read", section: "core" },
  { id: "brands", label: "Brands", href: "/admin/brands", permission: "admin:brands:read", section: "core" },
  { id: "audit", label: "Audit", href: "/admin/audit", permission: "admin:audit:read", section: "core" },
  {
    id: "creators",
    label: "Creators",
    href: "/admin/creators",
    permission: "admin:creators:read",
    feature: "creatorsReadLive",
    gatedWhenDisabled: true,
    section: "ops",
  },
  {
    id: "media",
    label: "Regional media",
    href: "/admin/media",
    permission: "admin:media:read",
    feature: "regionalMediaReadLive",
    gatedWhenDisabled: true,
    section: "ops",
  },
  {
    id: "verification",
    label: "Verification",
    href: "/admin/verification",
    permission: "admin:verification:review",
    feature: "verificationQueueLive",
    gatedWhenDisabled: true,
    section: "ops",
  },
  {
    id: "campaigns",
    label: "Campaigns",
    href: "/admin/campaigns",
    permission: "admin:campaigns:read",
    feature: "campaignsReadLive",
    gatedWhenDisabled: true,
    section: "ops",
  },
  {
    id: "moderation",
    label: "Moderation",
    href: "/admin/moderation",
    permission: "admin:creators:moderate",
    section: "ops",
  },
  {
    id: "support",
    label: "Support",
    href: "/admin/support",
    permission: "admin:support:read",
    feature: "supportTicketsLive",
    gatedWhenDisabled: true,
    section: "ops",
  },
  {
    id: "commercial",
    label: "Commercial metrics",
    href: "/admin/commercial",
    permission: "admin:finance:read",
    section: "commerce",
  },
  {
    id: "plans",
    label: "Plans",
    href: "/admin/plans",
    permission: "admin:billing:read",
    feature: "billingCatalogLive",
    gatedWhenDisabled: true,
    section: "commerce",
  },
  {
    id: "pricing",
    label: "Pricing",
    href: "/admin/pricing",
    permission: "admin:billing:read",
    feature: "billingCatalogLive",
    gatedWhenDisabled: true,
    section: "commerce",
  },
  {
    id: "commissions",
    label: "Commissions",
    href: "/admin/commissions",
    permission: "admin:billing:write",
    feature: "commissionsReadLive",
    gatedWhenDisabled: true,
    section: "commerce",
  },
  {
    id: "coupons",
    label: "Coupons",
    href: "/admin/coupons",
    permission: "admin:billing:write",
    feature: "couponsLive",
    gatedWhenDisabled: true,
    section: "commerce",
  },
  {
    id: "billing",
    label: "Billing",
    href: "/admin/billing",
    permission: "admin:billing:read",
    feature: "billingCatalogLive",
    gatedWhenDisabled: true,
    section: "commerce",
  },
  {
    id: "transactions",
    label: "Transactions",
    href: "/admin/transactions",
    permission: "admin:finance:read",
    feature: "transactionsReadLive",
    gatedWhenDisabled: true,
    section: "commerce",
  },
  {
    id: "refunds",
    label: "Refunds",
    href: "/admin/refunds",
    permission: "admin:finance:write",
    feature: "refundsReadLive",
    gatedWhenDisabled: true,
    section: "commerce",
  },
  {
    id: "payouts",
    label: "Payouts",
    href: "/admin/payouts",
    permission: "admin:finance:write",
    feature: "payoutsReadLive",
    gatedWhenDisabled: true,
    section: "commerce",
  },
  {
    id: "api-usage",
    label: "API usage",
    href: "/admin/api-usage",
    permission: "admin:finance:read",
    feature: "apiUsageLive",
    gatedWhenDisabled: true,
    section: "commerce",
  },
  {
    id: "ai-credits",
    label: "AI credits",
    href: "/admin/ai-credits",
    permission: "admin:finance:write",
    feature: "aiCreditsLive",
    gatedWhenDisabled: true,
    section: "commerce",
  },
  {
    id: "ai-agents",
    label: "AI Agent Control",
    href: "/admin/ai-agents",
    permission: "admin:settings:write",
    feature: "aiAgentsControlLive",
    gatedWhenDisabled: true,
    section: "system",
  },
  {
    id: "expenses",
    label: "Expenses",
    href: "/admin/expenses",
    permission: "admin:finance:write",
    feature: "expensesLive",
    gatedWhenDisabled: true,
    section: "commerce",
  },
  {
    id: "finance",
    label: "P&L",
    href: "/admin/finance",
    permission: "admin:finance:read",
    feature: "pnlLive",
    gatedWhenDisabled: true,
    section: "commerce",
  },
  {
    id: "tax",
    label: "Tax",
    href: "/admin/tax",
    permission: "admin:finance:read",
    feature: "taxPlanningLive",
    gatedWhenDisabled: true,
    section: "commerce",
  },
  {
    id: "automation",
    label: "Automation logs",
    href: "/admin/automation",
    permission: "admin:automation:read",
    feature: "automationLogsLive",
    gatedWhenDisabled: true,
    section: "system",
  },
  {
    id: "cms",
    label: "CMS",
    href: "/admin/cms",
    permission: "admin:cms:read",
    feature: "cmsLive",
    gatedWhenDisabled: true,
    section: "system",
  },
  { id: "roles", label: "Roles", href: "/admin/roles", permission: "admin:roles:manage", section: "system" },
  {
    id: "activation",
    label: "Activation",
    href: "/admin/activation",
    permission: "admin:users:read",
    section: "system",
  },
  {
    id: "help",
    label: "Help",
    href: "/admin/help",
    permission: "admin:access",
    section: "system",
  },
  { id: "settings", label: "Settings", href: "/admin/settings", permission: "admin:settings:write", section: "system" },
];

export function filterAdminNav(role: PlatformAdminRole | null): VisibleAdminNavItem[] {
  return ADMIN_NAV.flatMap((item) => {
    if (!canAdmin(role, item.permission, "aal2")) return [];
    const featureOff = item.feature ? !ADMIN_FEATURE_FLAGS[item.feature] : false;
    if (featureOff && !item.gatedWhenDisabled) return [];
    return [{ ...item, locked: featureOff }];
  });
}

export function canAccessAdminPath(pathname: string, role: PlatformAdminRole | null): boolean {
  const item =
    ADMIN_NAV.find((n) => n.href === pathname) ??
    ADMIN_NAV.find((n) => n.href !== "/admin" && pathname.startsWith(`${n.href}/`));
  if (!item) {
    return canAdmin(role, "admin:access", "aal2");
  }
  return canAdmin(role, item.permission, "aal2");
}
