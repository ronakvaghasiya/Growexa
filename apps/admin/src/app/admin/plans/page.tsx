import { Input } from "@growexa/ui";
import { DataTable, Pagination } from "@/components/data-table";
import { FilterBar } from "@/components/filter-bar";
import { InlineNotice, GatedPanel, PageHeader } from "@/components/gated-panel";
import { StatusChip } from "@/components/status-chip";
import { listBillingPlans, pageSize } from "@/lib/admin-data";
import { formatInrMinor } from "@/lib/admin-format";
import { ADMIN_FEATURE_FLAGS } from "@/lib/feature-flags";
import { requireAdminSession } from "@/lib/session";
import { adminSupabaseReady } from "@/lib/supabase";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminSession("admin:billing:read");
  const params = await searchParams;
  const page = Number(typeof params.page === "string" ? params.page : "1") || 1;
  const code = typeof params.code === "string" ? params.code : undefined;
  const pricesApproved =
    typeof params.prices_approved === "string" ? params.prices_approved : undefined;
  const active = typeof params.active === "string" ? params.active : undefined;
  const chargesLive = ADMIN_FEATURE_FLAGS.billingLive;

  if (!ADMIN_FEATURE_FLAGS.billingCatalogLive) {
    return (
      <div className="space-y-6">
        <PageHeader title="Subscription plans" description="Versioned plan catalog." />
        <GatedPanel
          title="Plan catalog unavailable"
          description="Catalog read flag is off. No invented plan prices."
          badge="Unavailable"
        />
      </div>
    );
  }

  if (!adminSupabaseReady()) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Subscription plans"
          description="Versioned plan catalog from billing_plan_versions."
        />
        <p className="text-sm text-ink-muted">Database unconfigured — cannot load plans.</p>
      </div>
    );
  }

  const { rows, total } = await listBillingPlans({ page, code, pricesApproved, active });
  const approvedCount = rows.filter((r) => r.prices_approved).length;
  const draftCount = rows.length - approvedCount;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Subscription plans"
        description="Versioned plan catalog from billing_plan_versions. Draft amounts are not public list prices and never imply a Razorpay charge."
      />
      <InlineNotice
        badge={chargesLive ? "Live charges" : "Draft catalog"}
        title={
          chargesLive
            ? "Plan mutations / live charges may be enabled"
            : "Prices not approved for live charges"
        }
        description="prices_approved=false means catalog draft — operator review only. billingLive stays off until provider + founder price lock."
      />
      <FilterBar submitLabel="Filter" ariaLabel="Filter plans" clearHref="/admin/plans">
        <Input
          name="code"
          defaultValue={code ?? ""}
          placeholder="Plan code"
          aria-label="Plan code"
          className="min-w-[8rem] max-w-[12rem] font-mono text-xs"
        />
        <select
          name="prices_approved"
          defaultValue={pricesApproved ?? ""}
          aria-label="prices_approved"
          className="h-10 rounded-md border border-border bg-bg-elevated px-3 text-sm"
        >
          <option value="">All approval states</option>
          <option value="true">prices_approved</option>
          <option value="false">draft (unapproved)</option>
        </select>
        <select
          name="active"
          defaultValue={active ?? ""}
          aria-label="Active"
          className="h-10 rounded-md border border-border bg-bg-elevated px-3 text-sm"
        >
          <option value="">All active states</option>
          <option value="true">active</option>
          <option value="false">inactive</option>
        </select>
      </FilterBar>
      <p className="text-xs text-ink-muted tabular-nums">
        {total} plan version{total === 1 ? "" : "s"}
        {rows.length > 0
          ? ` · page shows ${approvedCount} approved / ${draftCount} draft`
          : " · ₹0 catalog until seed/migration"}
      </p>
      <DataTable
        columns={[
          { key: "code", label: "Code" },
          { key: "name", label: "Name" },
          { key: "interval", label: "Interval" },
          { key: "amount", label: "Amount" },
          { key: "approved", label: "prices_approved" },
          { key: "active", label: "Active" },
        ]}
        rows={rows.map((row) => ({
          code: <span className="font-mono text-xs">{row.code}</span>,
          name: `${row.name} v${row.version}`,
          interval: row.interval,
          amount: (
            <span className="tabular-nums">
              {row.prices_approved
                ? formatInrMinor(row.amount_minor, row.currency)
                : `${formatInrMinor(row.amount_minor, row.currency)} · draft`}
            </span>
          ),
          approved: <StatusChip value={row.prices_approved ? "approved" : "draft"} />,
          active: <StatusChip value={row.active ? "active" : "disabled"} />,
        }))}
        empty="0 plan versions (₹0 catalog)."
      />
      <Pagination
        page={page}
        total={total}
        pageSize={pageSize()}
        basePath="/admin/plans"
        query={{ code, prices_approved: pricesApproved, active }}
      />
    </div>
  );
}
