import { Input } from "@growexa/ui";
import { DataTable, Pagination } from "@/components/data-table";
import { FilterBar } from "@/components/filter-bar";
import { InlineNotice, GatedPanel, PageHeader } from "@/components/gated-panel";
import { StatusChip } from "@/components/status-chip";
import { listBillingRefunds, pageSize } from "@/lib/admin-data";
import { formatInrMinor, formatIso, shortId } from "@/lib/admin-format";
import { ADMIN_FEATURE_FLAGS } from "@/lib/feature-flags";
import { requireAdminSession } from "@/lib/session";
import { adminSupabaseReady } from "@/lib/supabase";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminSession("admin:finance:write");
  const params = await searchParams;
  const page = Number(typeof params.page === "string" ? params.page : "1") || 1;
  const status = typeof params.status === "string" ? params.status : undefined;
  const orgId = typeof params.organization_id === "string" ? params.organization_id : undefined;
  const providerLive = ADMIN_FEATURE_FLAGS.paymentsProvider;

  if (!ADMIN_FEATURE_FLAGS.refundsReadLive) {
    return (
      <div className="space-y-6">
        <PageHeader title="Refunds" description="Refund request rows from schema." />
        <GatedPanel
          title="Refunds unavailable"
          description="Refund schema or ops flag is off. No invented refund totals."
          badge="Unavailable"
        />
      </div>
    );
  }

  if (!adminSupabaseReady()) {
    return (
      <div className="space-y-6">
        <PageHeader title="Refunds" description="Refund request rows from schema." />
        <p className="text-sm text-ink-muted">Database unconfigured — cannot load refunds.</p>
      </div>
    );
  }

  const { rows, total } = await listBillingRefunds({ page, status, organizationId: orgId });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Refunds"
        description="Refund request rows from billing_refunds. Empty = ₹0 requested. Provider execution stays off until payment confirmation contracts exist."
      />
      <InlineNotice
        badge={providerLive ? "Provider live" : "Reads only"}
        title={providerLive ? "Refund execution path available" : "Refund execution unavailable"}
        description="Never mark success early. Amounts shown only from billing_refunds rows — no Razorpay refund calls from this screen while the payments provider is off."
      />
      <FilterBar submitLabel="Filter" ariaLabel="Filter refunds" clearHref="/admin/refunds">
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
          <option value="requested">requested</option>
          <option value="processing">processing</option>
          <option value="succeeded">succeeded</option>
          <option value="failed">failed</option>
          <option value="canceled">canceled</option>
        </select>
      </FilterBar>
      <p className="text-xs text-ink-muted tabular-nums">
        {total} refund row{total === 1 ? "" : "s"}
      </p>
      <DataTable
        columns={[
          { key: "when", label: "When" },
          { key: "org", label: "Org" },
          { key: "invoice", label: "Invoice" },
          { key: "amount", label: "Amount" },
          { key: "status", label: "Status" },
          { key: "reason", label: "Reason", className: "max-w-[16rem] truncate" },
        ]}
        rows={rows.map((row) => ({
          when: formatIso(row.created_at),
          org: <span className="font-mono text-xs">{shortId(row.organization_id)}</span>,
          invoice: <span className="font-mono text-xs">{shortId(row.invoice_id)}</span>,
          amount: (
            <span className="tabular-nums">{formatInrMinor(row.amount_minor, row.currency)}</span>
          ),
          status: <StatusChip value={row.status} />,
          reason: row.reason,
        }))}
        empty="0 refund requests (₹0)."
      />
      <Pagination
        page={page}
        total={total}
        pageSize={pageSize()}
        basePath="/admin/refunds"
        query={{ status, organization_id: orgId }}
      />
    </div>
  );
}
