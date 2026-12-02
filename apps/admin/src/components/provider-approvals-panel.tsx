import { Badge, Card, CardContent, CardHeader, CardTitle } from "@growexa/ui";
import {
  providerStateBadgeVariant,
  providerStateLabel,
  type ProviderApprovalRow,
} from "@/lib/provider-approvals";

export function ProviderApprovalsPanel({
  rows,
  title = "Provider approvals",
  description = "Fail-closed Meta, Razorpay, and marketplace-class gates. No secrets. Do not flip live without founder + provider evidence.",
}: {
  rows: ProviderApprovalRow[];
  title?: string;
  description?: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
        <p className="text-sm text-ink-muted">{description}</p>
      </CardHeader>
      <CardContent className="space-y-0 divide-y divide-border p-0 px-6 pb-6">
        {rows.map((row) => (
          <div key={row.id} className="space-y-2 py-3 first:pt-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium text-ink">{row.label}</p>
              <Badge variant={providerStateBadgeVariant(row.state)}>
                {providerStateLabel(row.state)}
              </Badge>
            </div>
            <p className="text-xs text-ink-muted">{row.summary}</p>
            <ul className="grid gap-1 sm:grid-cols-2">
              {row.checklist.map((item) => (
                <li
                  key={item.label}
                  className="flex items-center gap-2 font-mono text-[11px] text-ink-muted"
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
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
