import type { ReactNode } from "react";
import { Badge, EmptyState } from "@growexa/ui";

export function GatedPanel({
  title,
  description,
  badge = "Unavailable",
}: {
  title: string;
  description: string;
  badge?: string;
}) {
  return (
    <EmptyState
      title={title}
      description={description}
      action={<Badge variant="warning">{badge}</Badge>}
    />
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div className="space-y-1">
        <h1 className="font-display text-2xl font-semibold text-ink">{title}</h1>
        {description ? <p className="text-sm text-ink-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}

export function ErrorBanner({ code }: { code?: string | null }) {
  if (!code) return null;
  const messages: Record<string, string> = {
    forbidden: "You do not have permission for that action.",
    reauth_required: "Re-enter your admin email to authorize this sensitive action.",
    confirmation_mismatch: "Confirmation did not match. No changes were made.",
    confirmation_required: "Confirm the risky toggle before saving.",
    reason_required: "A reason is required.",
    self_action_denied: "Self-modification of privileged status is denied.",
    invalid_input: "Invalid input.",
    create_failed: "Create failed. Check slug uniqueness and try again.",
    update_failed: "Update failed.",
    not_platform_admin: "Platform admin membership required.",
  };
  return (
    <p className="mb-4 rounded-md border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger" role="alert">
      {messages[code] ?? `Action failed (${code}).`}
    </p>
  );
}
