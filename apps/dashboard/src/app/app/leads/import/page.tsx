import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@growexa/ui";
import { ErrorBanner, PageHeader } from "@/components/crm/page-header";
import { SectionPanel } from "@/components/crm/section-panel";
import { leadCsvTemplate } from "@/lib/crm/lead-csv";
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
  const templateHref = `data:text/csv;charset=utf-8,${encodeURIComponent(leadCsvTemplate())}`;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title="Import CSV"
        description="Bulk create leads for this workspace. Formula cells are neutralized; duplicate emails per tenant are skipped."
        actions={
          <>
            <Link href="/app/leads/export">
              <Button variant="outline" size="sm">
                Export
              </Button>
            </Link>
            <Link href="/app/leads">
              <Button variant="outline" size="sm">
                Back
              </Button>
            </Link>
          </>
        }
      />
      <ErrorBanner code={error} />

      <SectionPanel
        title="Upload"
        description="Accepted headers: full_name/name, email, phone, source, status/stage, notes, next_action."
      >
        <form action={importLeadsCsvAction} className="grid gap-3">
          <label className="grid gap-1 text-sm" htmlFor="file">
            <span className="font-medium">CSV file</span>
            <input
              id="file"
              name="file"
              type="file"
              accept=".csv,text/csv"
              required
              className="text-sm file:mr-3 file:rounded-md file:border file:border-border file:bg-bg-muted file:px-3 file:py-1.5 file:text-sm"
            />
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit">Import</Button>
            <a href={templateHref} download="growexa-leads-template.csv">
              <Button type="button" variant="outline" size="sm">
                Download template
              </Button>
            </a>
          </div>
        </form>
      </SectionPanel>

      <SectionPanel title="Import rules">
        <ul className="list-disc space-y-1 pl-5 text-sm text-ink-muted">
          <li>Each row needs a name or email. Invalid emails are rejected with a line error.</li>
          <li>Status/stage must be a known pipeline stage; unknown values are skipped with an error.</li>
          <li>No sample customer data is preloaded — the template is headers only.</li>
        </ul>
      </SectionPanel>
    </div>
  );
}
