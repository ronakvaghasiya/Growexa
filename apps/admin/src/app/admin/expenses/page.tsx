import { Button, Input } from "@growexa/ui";
import { DataTable, Pagination } from "@/components/data-table";
import { FilterBar } from "@/components/filter-bar";
import { PageHeader, GatedPanel } from "@/components/gated-panel";
import { StatusChip } from "@/components/status-chip";
import { adminCreateExpenseAction, adminVoidExpenseAction } from "@/lib/expense-actions";
import { listExpenses } from "@/lib/expense-data";
import { ADMIN_FEATURE_FLAGS } from "@/lib/feature-flags";
import { requireAdminSession } from "@/lib/session";
import { adminSupabaseReady } from "@/lib/supabase";

const PAGE_SIZE = 20;

function formatInrPaise(paise: number, currency: string): string {
  if (currency === "INR") {
    return `₹${(paise / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  return `${paise} ${currency} (minor units)`;
}

export default async function AdminExpensesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminSession("admin:finance:write");
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : undefined;
  const kind = typeof params.kind === "string" ? params.kind : "all";
  const includeVoided = params.voided === "1";
  const page = Number(typeof params.page === "string" ? params.page : "1") || 1;

  if (!ADMIN_FEATURE_FLAGS.expensesLive) {
    return (
      <div className="space-y-6">
        <PageHeader title="Expenses" description="Operating expense ledger — schema not shipped." />
        <GatedPanel
          title="Expenses unavailable"
          description="No expense table or approvals workflow exists yet. This surface stays empty until a real cost ledger lands — no fabricated burn figures."
          badge="Unavailable"
        />
      </div>
    );
  }

  if (!adminSupabaseReady()) {
    return (
      <div className="space-y-6">
        <PageHeader title="Expenses" description="Platform operating expense ledger." />
        <p className="text-sm text-ink-muted">Database unconfigured — cannot load expenses.</p>
      </div>
    );
  }

  const { rows, total } = await listExpenses({
    q,
    kind,
    includeVoided,
    page,
    pageSize: PAGE_SIZE,
  });

  return (
    <div className="space-y-8">
      <PageHeader
        title="Expenses"
        description="Actual vs estimated platform costs with void audit. P&L aggregation stays gated until financeLive — no invented burn totals."
      />

      <section className="max-w-2xl space-y-3" aria-labelledby="expense-create-heading">
        <h2 id="expense-create-heading" className="font-display text-lg font-semibold">
          Record expense
        </h2>
        <form action={adminCreateExpenseAction} className="space-y-3 rounded-md border border-border p-4">
          <Input name="category" placeholder="Category (e.g. infrastructure)" aria-label="Category" required />
          <Input name="description" placeholder="Description" aria-label="Description" required />
          <Input
            name="amount_paise"
            placeholder="Amount in paise (e.g. 199900 for ₹1,999)"
            aria-label="Amount paise"
            required
          />
          <Input name="currency" defaultValue="INR" aria-label="Currency" />
          <Input name="incurred_on" type="date" aria-label="Incurred on" required />
          <label className="block text-sm">
            Kind
            <select
              name="kind"
              defaultValue="actual"
              className="ml-2 h-9 rounded-md border border-border bg-bg-elevated px-2 text-sm"
            >
              <option value="actual">Actual</option>
              <option value="estimated">Estimated</option>
            </select>
          </label>
          <Input name="reference" placeholder="Reference (no invoice PII)" aria-label="Reference" />
          <Button type="submit" size="sm">
            Add expense
          </Button>
        </form>
      </section>

      <FilterBar submitLabel="Filter" ariaLabel="Filter expenses" clearHref="/admin/expenses">
        <Input
          name="q"
          defaultValue={q ?? ""}
          placeholder="Search category / description"
          aria-label="Search"
          className="min-w-[14rem] flex-1"
        />
        <select
          name="kind"
          defaultValue={kind}
          aria-label="Kind"
          className="h-10 rounded-md border border-border bg-bg-elevated px-3 text-sm"
        >
          <option value="all">All kinds</option>
          <option value="actual">Actual</option>
          <option value="estimated">Estimated</option>
        </select>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="voided" value="1" defaultChecked={includeVoided} />
          Include voided
        </label>
      </FilterBar>

      <DataTable
        columns={[
          { key: "date", label: "Date" },
          { key: "category", label: "Category" },
          { key: "amount", label: "Amount" },
          { key: "kind", label: "Kind" },
          { key: "status", label: "Status" },
          { key: "actions", label: "" },
        ]}
        rows={rows.map((row) => ({
          date: row.incurredOn,
          category: (
            <div>
              <p className="font-medium">{row.category}</p>
              <p className="text-xs text-ink-muted">{row.description}</p>
            </div>
          ),
          amount: formatInrPaise(row.amountPaise, row.currency),
          kind: <span className="capitalize">{row.kind}</span>,
          status: row.voidedAt ? (
            <StatusChip value="voided" />
          ) : (
            <StatusChip value="recorded" />
          ),
          actions: row.voidedAt ? (
            <span className="text-xs text-ink-muted">{row.voidReason}</span>
          ) : (
            <form action={adminVoidExpenseAction} className="flex flex-wrap items-end gap-2">
              <input type="hidden" name="id" value={row.id} />
              <Input
                name="void_reason"
                placeholder="Void reason"
                aria-label={`Void reason for ${row.category}`}
                className="min-w-[10rem]"
                required
              />
              <Button type="submit" size="sm" variant="outline">
                Void
              </Button>
            </form>
          ),
        }))}
        empty="No expenses recorded."
      />
      <Pagination
        page={page}
        total={total}
        pageSize={PAGE_SIZE}
        basePath="/admin/expenses"
        query={{ q, kind, voided: includeVoided ? "1" : undefined }}
      />
    </div>
  );
}
