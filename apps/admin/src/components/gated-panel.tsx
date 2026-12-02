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

/** Compact notice above read-only tables when writes/live ops stay off. */
export function InlineNotice({
  title,
  description,
  badge = "Read-only",
}: {
  title: string;
  description: string;
  badge?: string;
}) {
  return (
    <div
      className="mb-4 flex flex-wrap items-start gap-3 rounded-md border border-border bg-bg-muted/40 px-3 py-2.5"
      role="status"
    >
      <Badge variant="warning">{badge}</Badge>
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="text-sm font-medium text-ink">{title}</p>
        <p className="text-xs text-ink-muted">{description}</p>
      </div>
    </div>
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

export function SuccessBanner({ flag }: { flag?: string | null }) {
  if (!flag) return null;
  const messages: Record<string, string> = {
    "1": "Saved.",
    created: "Organization created.",
    updated: "Updated.",
  };
  const text =
    flag === "1" || flag === "true"
      ? messages["1"]
      : (messages[flag] ?? "Action completed.");
  return (
    <p
      className="mb-4 rounded-md border border-success/30 bg-success/5 px-3 py-2 text-sm text-success"
      role="status"
    >
      {text}
    </p>
  );
}
