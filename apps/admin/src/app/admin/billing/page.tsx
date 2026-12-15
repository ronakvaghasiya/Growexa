import { evaluateBillingGates } from "@growexa/billing/gates";
import { Input } from "@growexa/ui";
import { DataTable, Pagination } from "@/components/data-table";
import { FilterBar } from "@/components/filter-bar";
import { InlineNotice, GatedPanel, PageHeader } from "@/components/gated-panel";
import { StatusChip } from "@/components/status-chip";
import { listBillingSubscriptions, pageSize } from "@/lib/admin-data";
import { formatIso, shortId } from "@/lib/admin-format";
import { ADMIN_FEATURE_FLAGS } from "@/lib/feature-flags";
import { requireAdminSession } from "@/lib/session";
import { adminSupabaseReady } from "@/lib/supabase";

const SUBSCRIPTION_STATUSES = [
  "trialing",
  "incomplete",
  "active",
  "past_due",
  "canceling",
  "canceled",
  "expired",
] as const;

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminSession("admin:billing:read");
  const params = await searchParams;
  const page = Number(typeof params.page === "string" ? params.page : "1") || 1;
  const status = typeof params.status === "string" ? params.status : undefined;
  const provider = typeof params.provider === "string" ? params.provider : undefined;
  const orgId = typeof params.organization_id === "string" ? params.organization_id : undefined;
  const gates = evaluateBillingGates();
  const live = ADMIN_FEATURE_FLAGS.billingLive && gates.liveChargesAllowed;

  if (!ADMIN_FEATURE_FLAGS.billingCatalogLive) {
    return (
      <div className="space-y-6">
        <PageHeader title="Billing" description="Subscription rows from schema." />
        <GatedPanel
          title="Billing reads unavailable"
          description="Catalog/subscription read flag is off. No invented MRR."
          badge="Unavailable"
        />
      </div>
    );
  }

  if (!adminSupabaseReady()) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Billing"
          description="Subscription rows from schema. Live charges stay gated until provider keys + price approval."
        />
        <p className="text-sm text-ink-muted">Database unconfigured — cannot load subscriptions.</p>
      </div>
    );
  }

  const { rows, total } = await listBillingSubscriptions({
    page,
    status,
    provider,
    organizationId: orgId,
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Billing"
        description="Subscription rows from billing_subscriptions. Empty = 0 subscriptions / ₹0 MRR. Never claim Razorpay charged without billingLive + provider evidence."
      />
      <InlineNotice
        badge={live ? "Live charges" : "Reads only"}
        title={live ? "Live charges allowed" : "Live charges unavailable"}
        description={
          live
            ? "Provider and price gates are cleared for this environment."
            : "Read-only subscription list. Intent analytics may exist without a charged subscription. No fabricated MRR or charge actions."
        }
      />
      <FilterBar submitLabel="Filter" ariaLabel="Filter subscriptions" clearHref="/admin/billing">
        <Input
          name="organization_id"
          defaultValue={orgId ?? ""}
          placeholder="Organization id"
          aria-label="Organization id"
          className="min-w-[14rem] flex-1 font-mono text-xs"
        />
        <select
          name="status"
          defaultValue={status ?? ""}
          aria-label="Status"
          className="h-10 rounded-md border border-border bg-bg-elevated px-3 text-sm"
        >
          <option value="">All statuses</option>
          {SUBSCRIPTION_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          name="provider"
          defaultValue={provider ?? ""}
          aria-label="Provider"
          className="h-10 rounded-md border border-border bg-bg-elevated px-3 text-sm"
        >
          <option value="">All providers</option>
          <option value="razorpay">razorpay</option>
          <option value="none">none</option>
        </select>
      </FilterBar>
      <p className="text-xs text-ink-muted tabular-nums">
        {total} subscription{total === 1 ? "" : "s"}
        {total === 0 ? " · ₹0 until checkout goes live" : ""}
      </p>
      <DataTable
        columns={[
          { key: "org", label: "Org" },
          { key: "plan", label: "Plan version" },
          { key: "status", label: "Status" },
          { key: "provider", label: "Provider" },
          { key: "cancel", label: "Cancel @ end" },
          { key: "period", label: "Period end" },
        ]}
        rows={rows.map((row) => ({
          org: <span className="font-mono text-xs">{shortId(row.organization_id)}</span>,
          plan: <span className="font-mono text-xs">{row.plan_version_id}</span>,
          status: <StatusChip value={row.status} />,
          provider: row.provider,
          cancel: row.cancel_at_period_end ? "yes" : "no",
          period: formatIso(row.current_period_end),
        }))}
        empty="0 subscriptions (₹0). Expected until checkout goes live."
      />
      <Pagination
        page={page}
        total={total}
        pageSize={pageSize()}
        basePath="/admin/billing"
        query={{ status, provider, organization_id: orgId }}
      />
    </div>
  );
}
