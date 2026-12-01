import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@growexa/ui";
import { ErrorBanner, PageHeader } from "@/components/crm/page-header";
import { importLeadsCsvAction } from "@/lib/crm/leads-actions";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Import leads" };

export default async function ImportLeadsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireDashboardWorkspace("/app/leads");
  const params = await searchParams;
  const error = typeof params.error === "string" ? params.error : null;

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <PageHeader
        title="Import CSV"
        description="Headers: full_name/name, email, phone, source, status/stage, notes, next_action. Formula cells are neutralized; duplicates skipped per tenant email."
        actions={
          <Link href="/app/leads">
            <Button variant="outline" size="sm">
              Back
            </Button>
          </Link>
        }
      />
      <ErrorBanner code={error} />
      <form action={importLeadsCsvAction} className="grid gap-3">
        <label className="grid gap-1 text-sm" htmlFor="file">
          <span className="font-medium">CSV file</span>
          <input
            id="file"
            name="file"
            type="file"
            accept=".csv,text/csv"
            required
            className="text-sm"
          />
        </label>
        <Button type="submit">Import</Button>
      </form>
    </div>
  );
}
