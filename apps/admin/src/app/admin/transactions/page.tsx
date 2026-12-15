import { Input } from "@growexa/ui";
import { DataTable, Pagination } from "@/components/data-table";
import { FilterBar } from "@/components/filter-bar";
import { InlineNotice, GatedPanel, PageHeader } from "@/components/gated-panel";
import { StatusChip } from "@/components/status-chip";
import { listBillingPaymentEvents, pageSize } from "@/lib/admin-data";
import { formatIso, shortId } from "@/lib/admin-format";
import { ADMIN_FEATURE_FLAGS } from "@/lib/feature-flags";
import { requireAdminSession } from "@/lib/session";
import { adminSupabaseReady } from "@/lib/supabase";

const PAYMENT_EVENT_STATUSES = ["received", "processed", "ignored", "failed"] as const;

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminSession("admin:finance:read");
  const params = await searchParams;
  const page = Number(typeof params.page === "string" ? params.page : "1") || 1;
  const status = typeof params.status === "string" ? params.status : undefined;
  const provider = typeof params.provider === "string" ? params.provider : undefined;
  const eventType = typeof params.event_type === "string" ? params.event_type : undefined;
  const orgId = typeof params.organization_id === "string" ? params.organization_id : undefined;
  const providerLive = ADMIN_FEATURE_FLAGS.paymentsProvider;

  if (!ADMIN_FEATURE_FLAGS.transactionsReadLive) {
    return (
      <div className="space-y-6">
        <PageHeader title="Transactions" description="Payment/webhook event ledger." />
        <GatedPanel
          title="Transactions unavailable"
          description="Transaction read flag is off. No invented payment totals."
          badge="Unavailable"
        />
      </div>
    );
  }

  if (!adminSupabaseReady()) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Transactions"
          description="Payment/webhook event ledger. No card data or provider secrets in this UI."
        />
        <p className="text-sm text-ink-muted">Database unconfigured — cannot load payment events.</p>
      </div>
    );
  }

  const { rows, total } = await listBillingPaymentEvents({
    page,
    status,
    provider,
    eventType,
    organizationId: orgId,
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Transactions"
        description="Payment/webhook event ledger from billing_payment_events. Empty = ₹0 processed. Payload bodies and secrets are never rendered."
      />
      <InlineNotice
        badge={providerLive ? "Provider live" : "Reads only"}
        title={providerLive ? "Payments provider enabled" : "Provider not live — no Razorpay charge claim"}
        description="Rows are billing_payment_events only. Webhook receipts ≠ charged success until reconciled invoices exist and paymentsProvider is on."
      />
      <FilterBar
        submitLabel="Filter"
        ariaLabel="Filter transactions"
        clearHref="/admin/transactions"
      >
        <Input
          name="organization_id"
          defaultValue={orgId ?? ""}
          placeholder="Organization id"
          aria-label="Organization id"
          className="min-w-[14rem] flex-1 font-mono text-xs"
        />
        <Input
          name="event_type"
          defaultValue={eventType ?? ""}
          placeholder="Event type"
          aria-label="Event type"
          className="min-w-[10rem] max-w-[14rem] font-mono text-xs"
        />
        <select
          name="status"
          defaultValue={status ?? ""}
          aria-label="Status"
          className="h-10 rounded-md border border-border bg-bg-elevated px-3 text-sm"
        >
          <option value="">All statuses</option>
          {PAYMENT_EVENT_STATUSES.map((s) => (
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
        {total} payment event{total === 1 ? "" : "s"}
        {total === 0 ? " · ₹0 until Razorpay webhooks fire" : ""}
      </p>
      <DataTable
        columns={[
          { key: "when", label: "When" },
          { key: "org", label: "Org" },
          { key: "provider", label: "Provider" },
          { key: "type", label: "Event" },
          { key: "status", label: "Status" },
        ]}
        rows={rows.map((row) => ({
          when: formatIso(row.created_at),
          org: (
            <span className="font-mono text-xs">
              {row.organization_id ? shortId(row.organization_id) : "—"}
            </span>
          ),
          provider: row.provider,
          type: <span className="font-mono text-xs">{row.event_type}</span>,
          status: <StatusChip value={row.status} />,
        }))}
        empty="0 payment events (₹0). Expected until Razorpay webhooks fire."
      />
      <Pagination
        page={page}
        total={total}
        pageSize={pageSize()}
        basePath="/admin/transactions"
        query={{ status, provider, event_type: eventType, organization_id: orgId }}
      />
    </div>
  );
}
