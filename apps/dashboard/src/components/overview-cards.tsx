import Link from "next/link";
import { Badge, Button, EmptyState } from "@growexa/ui";

export function EntryLink({
  href,
  title,
  description,
  locked = false,
}: {
  href: string;
  title: string;
  description: string;
  locked?: boolean;
}) {
  return (
    <div className="flex flex-col gap-2 border-b border-border py-3.5 last:border-b-0 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-medium text-ink">{title}</h3>
          {locked ? <Badge variant="warning">Unavailable</Badge> : null}
        </div>
        <p className="mt-1 text-sm text-ink-muted">{description}</p>
      </div>
      <Link href={href}>
        <Button variant={locked ? "outline" : "secondary"} size="sm">
          {locked ? "Details" : "Open"}
        </Button>
      </Link>
    </div>
  );
}

export function MetricEmpty({ label }: { label: string }) {
  return (
    <EmptyState
      title={label}
      description="No authorized data yet. Counts appear when real workspace activity exists — never invented."
      className="py-6"
    />
  );
}
