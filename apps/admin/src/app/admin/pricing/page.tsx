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
        <PageHeader title="Pricing" description="Integer minor-unit catalog." />
        <GatedPanel
          title="Pricing unavailable"
          description="Catalog read flag is off. No invented list prices."
          badge="Unavailable"
        />
      </div>
    );
  }

  if (!adminSupabaseReady()) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Pricing"
          description="Integer minor-unit catalog. Public website stays inquiry-only until founder/CA approval."
        />
        <p className="text-sm text-ink-muted">Database unconfigured — cannot load pricing.</p>
      </div>
    );
  }

  const { rows, total } = await listBillingPlans({ page, code, pricesApproved, active });
  const anyApprovedOnPage = rows.some((r) => r.prices_approved);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pricing"
        description="Integer minor-unit catalog. Public website stays inquiry-only until founder/CA approval. Never claim Razorpay charged from this screen."
      />
      <InlineNotice
        badge={anyApprovedOnPage && chargesLive ? "Approved + live" : "Draft / not live"}
        title={
          anyApprovedOnPage && chargesLive
            ? "Approved prices may drive live charges"
            : "No live price claims"
        }
        description="Draft catalog rows may show amounts for operator review. prices_approved=false is never a customer-facing list price. billingLive remains off."
      />
      <FilterBar submitLabel="Filter" ariaLabel="Filter pricing" clearHref="/admin/pricing">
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
        {total} pricing row{total === 1 ? "" : "s"}
        {total === 0 ? " · ₹0 until seed/migration" : ""}
      </p>
      <DataTable
        columns={[
          { key: "plan", label: "Plan" },
          { key: "interval", label: "Interval" },
          { key: "minor", label: "Minor units" },
          { key: "display", label: "Display" },
          { key: "flag", label: "prices_approved" },
        ]}
        rows={rows.map((row) => ({
          plan: (
            <div>
              <div>{row.name}</div>
              <div className="font-mono text-xs text-ink-muted">{row.id}</div>
            </div>
          ),
          interval: row.interval,
          minor: <span className="tabular-nums font-mono text-xs">{row.amount_minor}</span>,
          display: (
            <span className={`tabular-nums ${row.prices_approved ? "text-ink" : "text-ink-muted"}`}>
              {row.prices_approved
                ? formatInrMinor(row.amount_minor, row.currency)
                : `${formatInrMinor(row.amount_minor, row.currency)} · draft`}
            </span>
          ),
          flag: <StatusChip value={row.prices_approved ? "approved" : "draft"} />,
        }))}
        empty="0 pricing rows (₹0)."
      />
      <Pagination
        page={page}
        total={total}
        pageSize={pageSize()}
        basePath="/admin/pricing"
        query={{ code, prices_approved: pricesApproved, active }}
      />
    </div>
  );
}
