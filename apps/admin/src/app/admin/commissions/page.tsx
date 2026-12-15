import { Input } from "@growexa/ui";
import { DataTable, Pagination } from "@/components/data-table";
import { FilterBar } from "@/components/filter-bar";
import { InlineNotice, GatedPanel, PageHeader } from "@/components/gated-panel";
import { StatusChip } from "@/components/status-chip";
import {
  listCommissionRules,
  listCommissionSnapshots,
  pageSize,
} from "@/lib/admin-data";
import { formatBps, formatInrMinor, formatIso, shortId } from "@/lib/admin-format";
import { ADMIN_FEATURE_FLAGS } from "@/lib/feature-flags";
import { requireAdminSession } from "@/lib/session";
import { adminSupabaseReady } from "@/lib/supabase";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminSession("admin:billing:write");
  const params = await searchParams;
  const page = Number(typeof params.page === "string" ? params.page : "1") || 1;
  const orgId = typeof params.organization_id === "string" ? params.organization_id : undefined;
  const active = typeof params.active === "string" ? params.active : undefined;
  const name = typeof params.name === "string" ? params.name : undefined;
  const marketplaceLive = ADMIN_FEATURE_FLAGS.marketplaceLive;

  if (!ADMIN_FEATURE_FLAGS.commissionsReadLive) {
    return (
      <div className="space-y-6">
        <PageHeader title="Commissions" description="Campaign commission rule versions." />
        <GatedPanel
          title="Commissions unavailable"
          description="Commission read flag is off. No invented fee schedules."
          badge="Unavailable"
        />
      </div>
    );
  }

  if (!adminSupabaseReady()) {
    return (
      <div className="space-y-6">
        <PageHeader title="Commissions" description="Campaign commission rule versions." />
        <p className="text-sm text-ink-muted">Database unconfigured — cannot load commission rules.</p>
      </div>
    );
  }

  const [rules, snapshots] = await Promise.all([
    listCommissionRules({ page, organizationId: orgId, active, name }),
    listCommissionSnapshots({ page: 1, organizationId: orgId }),
  ]);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Commissions"
        description="Campaign commission rule versions and snapshots. Empty = ₹0 fee basis. No retroactive fee UI."
      />
      <InlineNotice
        badge={marketplaceLive ? "Marketplace live" : "Reads only"}
        title={marketplaceLive ? "Commission writes may be enabled" : "Rule edits gated"}
        description="Showing campaign_commission_rules and campaign_commission_snapshots. Marketplace live stays off — no invented GMV or retroactive fee changes from this screen."
      />

      <FilterBar
        submitLabel="Filter"
        ariaLabel="Filter commission rules"
        clearHref="/admin/commissions"
      >
        <Input
          name="organization_id"
          defaultValue={orgId ?? ""}
          placeholder="Organization id"
          aria-label="Organization id"
          className="min-w-[14rem] flex-1 font-mono text-xs"
        />
        <Input
          name="name"
          defaultValue={name ?? ""}
          placeholder="Rule name"
          aria-label="Rule name"
          className="min-w-[10rem] max-w-[14rem]"
        />
        <select
          name="active"
          defaultValue={active ?? ""}
          aria-label="Active"
          className="h-10 rounded-md border border-border bg-bg-elevated px-3 text-sm"
        >
          <option value="">All</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
      </FilterBar>
      <p className="text-xs text-ink-muted tabular-nums">
        {rules.total} rule{rules.total === 1 ? "" : "s"}
        {rules.total === 0 ? " · ₹0 fee basis until rules are seeded" : ""}
      </p>
      <DataTable
        columns={[
          { key: "name", label: "Rule" },
          { key: "org", label: "Scope" },
          { key: "fee", label: "Fee" },
          { key: "version", label: "Version" },
          { key: "active", label: "Active" },
          { key: "from", label: "Effective" },
        ]}
        rows={rules.rows.map((row) => ({
          name: row.name,
          org: row.organization_id ? (
            <span className="font-mono text-xs">{shortId(row.organization_id)}</span>
          ) : (
            "Global"
          ),
          fee: <span className="tabular-nums">{formatBps(row.fee_bps)}</span>,
          version: <span className="tabular-nums">{row.version}</span>,
          active: <StatusChip value={row.active ? "active" : "disabled"} />,
          from: formatIso(row.effective_from),
        }))}
        empty="0 commission rules (₹0 fee basis)."
      />
      <Pagination
        page={page}
        total={rules.total}
        pageSize={pageSize()}
        basePath="/admin/commissions"
        query={{ organization_id: orgId, active, name }}
      />

      <section className="space-y-3" aria-labelledby="commission-snapshots-heading">
        <h2 id="commission-snapshots-heading" className="font-display text-lg font-semibold">
          Commission snapshots
        </h2>
        <p className="text-xs text-ink-muted tabular-nums">
          {snapshots.total} snapshot{snapshots.total === 1 ? "" : "s"}
          {snapshots.total === 0 ? " · ₹0 until campaigns earn" : ""}
        </p>
        <DataTable
          columns={[
            { key: "when", label: "When" },
            { key: "campaign", label: "Campaign" },
            { key: "org", label: "Org" },
            { key: "base", label: "Base" },
            { key: "fee", label: "Fee" },
            { key: "bps", label: "bps" },
            { key: "ver", label: "Rule ver" },
          ]}
          rows={snapshots.rows.map((row) => ({
            when: formatIso(row.created_at),
            campaign: <span className="font-mono text-xs">{shortId(row.campaign_id)}</span>,
            org: <span className="font-mono text-xs">{shortId(row.organization_id)}</span>,
            base: (
              <span className="tabular-nums">
                {formatInrMinor(row.base_amount_minor, row.currency)}
              </span>
            ),
            fee: (
              <span className="tabular-nums">{formatInrMinor(row.fee_minor, row.currency)}</span>
            ),
            bps: <span className="tabular-nums">{formatBps(row.fee_bps)}</span>,
            ver: <span className="tabular-nums">{row.rule_version}</span>,
          }))}
          empty="0 commission snapshots (₹0)."
        />
      </section>
    </div>
  );
}
