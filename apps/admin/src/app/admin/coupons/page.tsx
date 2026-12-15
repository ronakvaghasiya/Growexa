import Link from "next/link";
import { Button, Input } from "@growexa/ui";
import { DataTable, Pagination } from "@/components/data-table";
import { FilterBar } from "@/components/filter-bar";
import { PageHeader, GatedPanel } from "@/components/gated-panel";
import { StatusChip } from "@/components/status-chip";
import { adminUpsertCouponAction } from "@/lib/coupon-actions";
import { listCoupons } from "@/lib/coupon-data";
import { ADMIN_FEATURE_FLAGS } from "@/lib/feature-flags";
import { requireAdminSession } from "@/lib/session";
import { adminSupabaseReady } from "@/lib/supabase";

const PAGE_SIZE = 20;

export default async function AdminCouponsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminSession("admin:billing:write");
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : undefined;
  const active = typeof params.active === "string" ? params.active : "all";
  const page = Number(typeof params.page === "string" ? params.page : "1") || 1;

  if (!ADMIN_FEATURE_FLAGS.couponsLive) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Coupons"
          description="Discount codes require billing live + approved pricing."
        />
        <GatedPanel
          title="Coupons unavailable"
          description="No coupon table or redemption ledger exists. Coupon UI will not invent discount codes."
          badge="Unavailable"
        />
      </div>
    );
  }

  if (!adminSupabaseReady()) {
    return (
      <div className="space-y-6">
        <PageHeader title="Coupons" description="Coupon catalog and redemption limits." />
        <p className="text-sm text-ink-muted">Database unconfigured — cannot load coupons.</p>
      </div>
    );
  }

  const { rows, total } = await listCoupons({
    q,
    active: active === "all" ? undefined : active,
    page,
    pageSize: PAGE_SIZE,
  });

  return (
    <div className="space-y-8">
      <PageHeader
        title="Coupons"
        description="Catalog with expiry, caps, and stacking rules. Checkout redemption stays gated until billing goes live — no invented codes."
      />

      <section className="max-w-2xl space-y-3" aria-labelledby="coupon-create-heading">
        <h2 id="coupon-create-heading" className="font-display text-lg font-semibold">
          New coupon
        </h2>
        <form action={adminUpsertCouponAction} className="space-y-3 rounded-md border border-border p-4">
          <Input name="code" placeholder="CODE_HERE" aria-label="Code" required />
          <label className="block text-sm">
            Discount type
            <select
              name="discount_type"
              defaultValue="percent"
              className="ml-2 h-9 rounded-md border border-border bg-bg-elevated px-2 text-sm"
            >
              <option value="percent">Percent</option>
              <option value="fixed">Fixed (paise)</option>
            </select>
          </label>
          <Input name="percent_off" placeholder="Percent off (e.g. 10)" aria-label="Percent off" />
          <Input
            name="amount_off_paise"
            placeholder="Amount off in paise (fixed only)"
            aria-label="Amount off paise"
          />
          <Input name="currency" defaultValue="INR" aria-label="Currency" />
          <Input name="max_redemptions" placeholder="Max redemptions (optional)" aria-label="Max redemptions" />
          <Input name="starts_at" type="datetime-local" aria-label="Starts at" />
          <Input name="ends_at" type="datetime-local" aria-label="Ends at" />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="allow_stacking" />
            Allow stacking with other active coupons
          </label>
          <Input name="notes" placeholder="Internal notes" aria-label="Notes" />
          <Button type="submit" size="sm">
            Create coupon
          </Button>
        </form>
      </section>

      <FilterBar submitLabel="Filter" ariaLabel="Filter coupons" clearHref="/admin/coupons">
        <Input
          name="q"
          defaultValue={q ?? ""}
          placeholder="Search code"
          aria-label="Search code"
          className="min-w-[14rem] flex-1"
        />
        <select
          name="active"
          defaultValue={active}
          aria-label="Active"
          className="h-10 rounded-md border border-border bg-bg-elevated px-3 text-sm"
        >
          <option value="all">All</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
      </FilterBar>

      <DataTable
        columns={[
          { key: "code", label: "Code" },
          { key: "discount", label: "Discount" },
          { key: "redemptions", label: "Redeemed" },
          { key: "active", label: "Active" },
          { key: "updated", label: "Updated" },
          { key: "actions", label: "" },
        ]}
        rows={rows.map((row) => ({
          code: <span className="font-mono text-sm">{row.code}</span>,
          discount:
            row.discountType === "percent"
              ? `${row.percentOff}%`
              : `${row.amountOffPaise} ${row.currency} paise`,
          redemptions: `${row.redemptionCount}${row.maxRedemptions != null ? ` / ${row.maxRedemptions}` : ""}`,
          active: <StatusChip value={row.active ? "active" : "inactive"} />,
          updated: new Date(row.updatedAt).toLocaleString(),
          actions: (
            <Link className="underline-offset-2 hover:underline" href={`/admin/coupons/${row.id}`}>
              Open
            </Link>
          ),
        }))}
        empty="No coupons yet."
      />
      <Pagination
        page={page}
        total={total}
        pageSize={PAGE_SIZE}
        basePath="/admin/coupons"
        query={{ q, active }}
      />
    </div>
  );
}
