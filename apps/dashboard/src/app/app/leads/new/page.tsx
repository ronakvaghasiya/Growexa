import type { Metadata } from "next";
import Link from "next/link";
import { Button, Input } from "@growexa/ui";
import { selectControlClassName, textareaControlClassName } from "@/components/crm/form-control";
import { ErrorBanner, PageHeader } from "@/components/crm/page-header";
import { SectionPanel } from "@/components/crm/section-panel";
import { createLeadAction } from "@/lib/crm/leads-actions";
import { listOrgMembers } from "@/lib/crm/leads-data";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "New lead" };

export default async function NewLeadPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const workspace = await requireDashboardWorkspace("/app/leads");
  const params = await searchParams;
  const error = typeof params.error === "string" ? params.error : null;
  const members = await listOrgMembers(workspace.active.organizationId);

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <PageHeader
        title="New lead"
        description="Manual capture with consent. Duplicate-submit prevention is server-side."
        actions={
          <Link href="/app/leads">
            <Button variant="outline" size="sm">
              Back
            </Button>
          </Link>
        }
      />
      <ErrorBanner code={error} />

      <SectionPanel title="Lead details">
        <form action={createLeadAction} className="grid gap-3">
          <label className="grid gap-1 text-sm" htmlFor="full_name">
            <span className="font-medium">Full name</span>
            <Input id="full_name" name="full_name" maxLength={160} autoComplete="name" />
          </label>
          <label className="grid gap-1 text-sm" htmlFor="email">
            <span className="font-medium">Email</span>
            <Input id="email" name="email" type="email" maxLength={320} autoComplete="email" />
          </label>
          <label className="grid gap-1 text-sm" htmlFor="phone">
            <span className="font-medium">Phone</span>
            <Input id="phone" name="phone" maxLength={40} autoComplete="tel" />
          </label>
          <label className="grid gap-1 text-sm" htmlFor="source">
            <span className="font-medium">Source</span>
            <Input id="source" name="source" maxLength={80} defaultValue="manual" />
          </label>
          <label className="grid gap-1 text-sm" htmlFor="owner_user_id">
            <span className="font-medium">Owner</span>
            <select
              id="owner_user_id"
              name="owner_user_id"
              className={selectControlClassName}
              defaultValue={workspace.userId}
            >
              {members.map((m) => (
                <option key={m.userId} value={m.userId}>
                  {m.displayName || m.userId.slice(0, 8)} ({m.role})
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-sm" htmlFor="next_action">
            <span className="font-medium">Next action</span>
            <Input id="next_action" name="next_action" maxLength={240} />
          </label>
          <label className="grid gap-1 text-sm" htmlFor="next_action_due_at">
            <span className="font-medium">Due date</span>
            <Input id="next_action_due_at" name="next_action_due_at" type="datetime-local" />
          </label>
          <label className="grid gap-1 text-sm" htmlFor="notes">
            <span className="font-medium">Notes</span>
            <textarea
              id="notes"
              name="notes"
              maxLength={4000}
              rows={4}
              className={textareaControlClassName}
            />
          </label>
          <label className="flex items-start gap-2 text-sm">
            <input id="consent" name="consent" type="checkbox" className="mt-1" required />
            <span>
              I confirm the contact consented to be contacted about this enquiry (required for
              follow-up email).
            </span>
          </label>
          <Button type="submit" size="sm" className="w-fit">
            Create lead
          </Button>
        </form>
      </SectionPanel>
    </div>
  );
}
