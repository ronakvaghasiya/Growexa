import Link from "next/link";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@growexa/ui";
import { PageHeader } from "@/components/gated-panel";
import { ModuleStatusStrip } from "@/components/module-status";
import { countActivePilots, countOrgsByType, countProfiles } from "@/lib/admin-data";
import { ADMIN_FEATURE_FLAGS } from "@/lib/feature-flags";
import { countProviderStates, listAdminProviderApprovals } from "@/lib/provider-approvals";
import { requireAdminSession } from "@/lib/session";

export default async function AdminOverviewPage() {
  await requireAdminSession("admin:access");
  const [byType, orgStatus, users] = await Promise.all([
    countOrgsByType(),
    countActivePilots(),
    countProfiles(),
  ]);
  const providerCounts = countProviderStates(listAdminProviderApprovals());

  const cards = [
    { label: "Profiles", value: users, href: "/admin/users" },
    { label: "Active orgs", value: orgStatus.active, href: "/admin/orgs" },
    { label: "Paused", value: orgStatus.paused, href: "/admin/orgs?status=paused" },
    { label: "Disabled", value: orgStatus.disabled, href: "/admin/orgs?status=disabled" },
    { label: "Agencies", value: byType.agency ?? 0, href: "/admin/agencies" },
    { label: "Business", value: byType.business ?? 0, href: "/admin/orgs?org_type=business" },
    { label: "Brands", value: byType.brand ?? 0, href: "/admin/brands" },
    { label: "Creators (orgs)", value: byType.creator ?? 0, href: "/admin/creators" },
  ];

  const modules = [
    {
      id: "orgs",
      label: "Orgs / users",
      available: true,
      detail: "Schema-backed mutations with reauth",
    },
    {
      id: "audit",
      label: "Audit",
      available: true,
      detail: "Append-only audit_logs",
    },
    {
      id: "billing",
      label: "Billing catalog",
      available: ADMIN_FEATURE_FLAGS.billingCatalogLive,
      detail: "Plans/pricing/subs reads; billingLive charges still off",
    },
    {
      id: "transactions",
      label: "Transactions",
      available: ADMIN_FEATURE_FLAGS.transactionsReadLive,
      detail: "Payment event reads; provider execution off",
    },
    {
      id: "credits",
      label: "AI credits / usage",
      available: ADMIN_FEATURE_FLAGS.aiCreditsLive && ADMIN_FEATURE_FLAGS.apiUsageLive,
      detail: "Schema reads + manual grants; no Razorpay top-ups",
    },
    {
      id: "automation",
      label: "Automation logs",
      available: ADMIN_FEATURE_FLAGS.automationLogsLive,
      detail: "Dispatch receipts; n8n workflows still gated",
    },
    {
      id: "refunds",
      label: "Refunds",
      available: ADMIN_FEATURE_FLAGS.refundsReadLive,
      detail: "billing_refunds reads; provider execution off",
    },
    {
      id: "commissions",
      label: "Commissions",
      available: ADMIN_FEATURE_FLAGS.commissionsReadLive,
      detail: "Rules + snapshots reads; marketplace writes still gated",
    },
    {
      id: "payouts",
      label: "Payouts",
      available: ADMIN_FEATURE_FLAGS.payoutsReadLive,
      detail: "Earnings/settlements reads + estimated notes; Razorpay off",
    },
    {
      id: "finance",
      label: "P&L / tax",
      available: ADMIN_FEATURE_FLAGS.pnlLive && ADMIN_FEATURE_FLAGS.taxPlanningLive,
      detail: "Schema-derived rollups; formal filings still off",
    },
    {
      id: "cms",
      label: "CMS",
      available: ADMIN_FEATURE_FLAGS.cmsLive,
      detail: "Draft/publish + version history; public published-only",
    },
    {
      id: "coupons",
      label: "Coupons",
      available: ADMIN_FEATURE_FLAGS.couponsLive,
      detail: "Catalog + redeem RPC; checkout still billing-gated",
    },
    {
      id: "expenses",
      label: "Expenses",
      available: ADMIN_FEATURE_FLAGS.expensesLive,
      detail: "Platform ledger; feeds P&L opex lines",
    },
    {
      id: "creators",
      label: "Creators reads",
      available: ADMIN_FEATURE_FLAGS.creatorsReadLive,
      statusLabel: ADMIN_FEATURE_FLAGS.marketplaceLive
        ? "Ready"
        : "Reads only — Not live — pending provider approval",
      detail: "creators table reads; marketplaceLive still off",
    },
    {
      id: "campaigns",
      label: "Campaigns reads",
      available: ADMIN_FEATURE_FLAGS.campaignsReadLive,
      statusLabel: ADMIN_FEATURE_FLAGS.campaignModerationLive
        ? "Ready"
        : "Reads only — Not live — pending provider approval",
      detail: "campaigns table reads; moderation/live still off",
    },
    {
      id: "regional",
      label: "Regional media reads",
      available: ADMIN_FEATURE_FLAGS.regionalMediaReadLive,
      statusLabel: ADMIN_FEATURE_FLAGS.regionalMediaLive
        ? "Ready"
        : "Reads only — Not live — pending provider approval",
      detail: "regional_media_pages reads; import/live still off",
    },
    {
      id: "marketplace",
      label: "Marketplace live",
      available: ADMIN_FEATURE_FLAGS.marketplaceLive,
      detail: "Live marketplace stays Not live — pending provider approval",
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Overview"
        description="Organization and profile counts only — no vanity metrics. Marketplace live, Razorpay payouts, and live charges stay gated until enabled."
      />
      <div className="flex flex-wrap items-center gap-2">
        <Badge>Commercial ops</Badge>
        <Badge variant="warning">
          {providerCounts.pending} provider(s) pending approval
        </Badge>
        <Badge variant="muted">{providerCounts.notLive} not live</Badge>
        <Link href="/admin/commercial" className="text-xs text-ink underline-offset-2 hover:underline">
          Commercial metrics
        </Link>
        <Link href="/admin/settings" className="text-xs text-ink underline-offset-2 hover:underline">
          Provider checklist
        </Link>
      </div>
      <ModuleStatusStrip items={modules} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <Link key={card.label} href={card.href} className="block">
            <Card className="h-full transition-colors hover:bg-bg-muted/40">
              <CardHeader className="pb-2">
                <CardDescription>{card.label}</CardDescription>
                <CardTitle className="text-3xl tabular-nums">{card.value}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-ink-muted">
                  From live tables when Supabase is configured; otherwise 0.
                </p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
