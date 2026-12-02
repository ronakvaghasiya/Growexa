import type { ReactNode } from "react";
import Link from "next/link";
import { Badge, Button, EmptyState } from "@growexa/ui";

export function GatedPanel({
  title,
  description,
  badge = "Unavailable",
  href = "/app/settings/integrations",
  actionLabel = "View integrations",
}: {
  title: string;
  description: string;
  badge?: string;
  href?: string;
  actionLabel?: string;
}) {
  return (
    <EmptyState
      title={title}
      description={description}
      action={
        <div className="flex flex-wrap items-center gap-3">
          <Badge variant="warning">{badge}</Badge>
          <Link href={href}>
            <Button variant="outline" size="sm">
              {actionLabel}
            </Button>
          </Link>
        </div>
      }
    />
  );
}

export function OverviewSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-3">
      <div>
        <h2 className="font-display text-xl font-semibold text-ink">{title}</h2>
        {description ? <p className="mt-1 text-sm text-ink-muted">{description}</p> : null}
      </div>
      {children}
    </section>
  );
}
