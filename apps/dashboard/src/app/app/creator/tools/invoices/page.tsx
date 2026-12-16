import type { Metadata } from "next";
import { Badge, EmptyState, Stack } from "@growexa/ui";
import { saveCreatorInvoiceAction } from "@/lib/creator-tools/actions";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { createDashboardSupabase, dashboardSupabaseReady } from "@/lib/supabase";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Creator invoices" };

export default async function CreatorInvoicesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const workspace = await requireDashboardWorkspace("/app/creator/tools/invoices");
  const live = isFeatureEnabled("creatorToolsLive");
  const params = await searchParams;
  const saved = params.saved === "1";

  let invoices: Array<{
    id: string;
    invoice_number: string;
    client_name: string;
    total_minor: number;
    status: string;
  }> = [];
  if (live && dashboardSupabaseReady()) {
    const supabase = await createDashboardSupabase();
    const { data } = await supabase
      .from("creator_invoices")
      .select("id, invoice_number, client_name, total_minor, status")
      .eq("organization_id", workspace.active.organizationId)
      .order("created_at", { ascending: false })
      .limit(50);
    invoices = (data ?? []) as typeof invoices;
  }

  return (
    <Stack className="gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Creator invoices</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Workspace invoice drafts for brand collabs. Not platform Razorpay invoices and not a CA
          tax invoice unless reviewed.
        </p>
      </div>

      {!live ? (
        <EmptyState
          title="Creator tools unavailable"
          description="creatorToolsLive is off."
          action={<Badge variant="warning">Unavailable</Badge>}
        />
      ) : (
        <>
          {saved ? <p className="text-sm text-ink-muted">Invoice draft saved.</p> : null}
          <form action={saveCreatorInvoiceAction} className="space-y-3 border-y border-border py-6">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm">
                <span className="text-ink-muted">Invoice number</span>
                <input
                  name="invoiceNumber"
                  required
                  className="mt-1 w-full rounded-md border border-border bg-transparent px-3 py-2"
                />
              </label>
              <label className="block text-sm">
                <span className="text-ink-muted">Client name</span>
                <input
                  name="clientName"
                  required
                  className="mt-1 w-full rounded-md border border-border bg-transparent px-3 py-2"
                />
              </label>
              <label className="block text-sm">
                <span className="text-ink-muted">Client email</span>
                <input
                  name="clientEmail"
                  type="email"
                  className="mt-1 w-full rounded-md border border-border bg-transparent px-3 py-2"
                />
              </label>
              <label className="block text-sm">
                <span className="text-ink-muted">Tax %</span>
                <input
                  name="taxPct"
                  type="number"
                  min={0}
                  max={50}
                  step={0.01}
                  defaultValue={0}
                  className="mt-1 w-full rounded-md border border-border bg-transparent px-3 py-2"
                />
              </label>
            </div>
            <label className="block text-sm">
              <span className="text-ink-muted">Line description</span>
              <input
                name="lineDescription"
                required
                className="mt-1 w-full rounded-md border border-border bg-transparent px-3 py-2"
              />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm">
                <span className="text-ink-muted">Quantity</span>
                <input
                  name="quantity"
                  type="number"
                  min={1}
                  defaultValue={1}
                  className="mt-1 w-full rounded-md border border-border bg-transparent px-3 py-2"
                />
              </label>
              <label className="block text-sm">
                <span className="text-ink-muted">Unit price (INR)</span>
                <input
                  name="unitInr"
                  type="number"
                  min={0}
                  step={1}
                  required
                  className="mt-1 w-full rounded-md border border-border bg-transparent px-3 py-2"
                />
              </label>
            </div>
            <label className="block text-sm">
              <span className="text-ink-muted">Notes</span>
              <textarea
                name="notes"
                rows={2}
                className="mt-1 w-full rounded-md border border-border bg-transparent px-3 py-2"
              />
            </label>
            <button type="submit" className="rounded-md bg-brand px-4 py-2 text-sm text-[#F7F6F2]">
              Save draft invoice
            </button>
          </form>

          {invoices.length === 0 ? (
            <EmptyState
              title="No invoices yet"
              description="Honest empty — drafts appear after you save one."
              action={<Badge variant="warning">Empty</Badge>}
            />
          ) : (
            <ul className="divide-y divide-border border-y border-border">
              {invoices.map((inv) => (
                <li key={inv.id} className="flex justify-between py-3 text-sm">
                  <span>
                    {inv.invoice_number} · {inv.client_name} · {inv.status}
                  </span>
                  <span>₹{(inv.total_minor / 100).toLocaleString("en-IN")}</span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </Stack>
  );
}
