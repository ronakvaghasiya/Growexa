import { Badge } from "@growexa/ui";
import { SectionPanel } from "@/components/crm/section-panel";
import {
  providerStateBadgeVariant,
  providerStateLabel,
  type ProviderApprovalRow,
} from "@/lib/provider-approvals";

export function ProviderApprovalsPanel({
  rows,
  title = "Provider approvals",
  description = "Fail-closed integration status. Credentials are never shown. Live activation needs founder and provider approval — nothing is invented here.",
}: {
  rows: ProviderApprovalRow[];
  title?: string;
  description?: string;
}) {
  return (
    <SectionPanel title={title} description={description}>
      <ul className="divide-y divide-border">
        {rows.map((row) => (
          <li key={row.id} className="space-y-2 py-3 first:pt-0 last:pb-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-medium text-ink">{row.label}</p>
              <Badge variant={providerStateBadgeVariant(row.state)}>
                {providerStateLabel(row.state)}
              </Badge>
            </div>
            <p className="text-sm text-ink-muted">{row.summary}</p>
            <ul className="grid gap-1 sm:grid-cols-2">
              {row.checklist.map((item) => (
                <li
                  key={item.label}
                  className="flex items-center gap-2 text-xs text-ink-muted"
                >
                  <span
                    aria-hidden
                    className={
                      item.done
                        ? "inline-block size-1.5 rounded-full bg-success"
                        : "inline-block size-1.5 rounded-full bg-border"
                    }
                  />
                  <span>
                    {item.label}
                    <span className="sr-only">
                      {item.done ? ": complete" : ": incomplete"}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </SectionPanel>
  );
}
