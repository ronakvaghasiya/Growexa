import Link from "next/link";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@growexa/ui";
import { PageHeader } from "@/components/gated-panel";
import { countActivePilots, countOrgsByType, countProfiles } from "@/lib/admin-data";
import { countProviderStates, listAdminProviderApprovals } from "@/lib/provider-approvals";
import { requireAdminSession } from "@/lib/session";

export default async function AdminOverviewPage() {
  await requireAdminSession("admin:access");
  const [byType, pilots, users] = await Promise.all([
    countOrgsByType(),
    countActivePilots(),
    countProfiles(),
  ]);
  const providerCounts = countProviderStates(listAdminProviderApprovals());

  const cards = [
    { label: "Profiles", value: users, href: "/admin/users" },
    { label: "Active orgs", value: pilots.active, href: "/admin/orgs" },
    { label: "Paused", value: pilots.paused, href: "/admin/orgs" },
    { label: "Disabled", value: pilots.disabled, href: "/admin/orgs" },
    { label: "Agencies", value: byType.agency ?? 0, href: "/admin/agencies" },
    { label: "Business", value: byType.business ?? 0, href: "/admin/orgs" },
    { label: "Brands", value: byType.brand ?? 0, href: "/admin/brands" },
    { label: "Creators (orgs)", value: byType.creator ?? 0, href: "/admin/creators" },
  ];

  return (
    <div>
      <PageHeader
        title="Overview"
        description="Organization and profile counts only — no vanity metrics. Marketplace and finance surfaces stay gated until enabled."
      />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Badge>Commercial ops</Badge>
        <Badge variant="warning">
          {providerCounts.pending} provider(s) pending approval
        </Badge>
        <Badge variant="muted">{providerCounts.notLive} not live</Badge>
        <Link href="/admin/settings" className="text-xs text-ink underline-offset-2 hover:underline">
          Provider checklist
        </Link>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <Link key={card.label} href={card.href} className="block">
            <Card className="h-full transition-colors hover:bg-bg-muted/40">
              <CardHeader className="pb-2">
                <CardDescription>{card.label}</CardDescription>
                <CardTitle className="text-3xl tabular-nums">{card.value}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-ink-muted">From live tables when Supabase is configured; otherwise 0.</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
