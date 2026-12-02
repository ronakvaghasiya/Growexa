import Link from "next/link";
import type { ReactNode } from "react";
import { Badge } from "@growexa/ui";
import { PageHeader } from "@/components/crm/page-header";
import type { CreditSnapshot } from "@/lib/studio/studio-data";

const ERROR_COPY: Record<string, string> = {
  validation: "Check the required fields and try again.",
  forbidden: "You do not have permission for that action.",
  ai_gated: "Generation is unavailable until an AI provider is configured.",
  insufficient_balance: "Not enough AI credits for this tool.",
  credits_backend_unavailable:
    "Credits ledger unavailable — check the database connection for this environment.",
  supabase_unconfigured: "Database is not configured in this environment.",
  token_cap: "Monthly token cap reached for this workspace.",
  persist_failed: "Could not persist generation history.",
  update_failed: "Could not update generation.",
  delete_failed: "Could not delete generation.",
  grant_failed: "Could not grant credits.",
  studio_gated: "AI Studio is unavailable in this environment.",
  ai_missing_key: "AI provider is not configured.",
  ai_timeout: "Provider timed out.",
  ai_provider_error: "Provider error.",
  ai_invalid_schema: "Model returned invalid structured output.",
  ai_refusal: "Model refused the request.",
  ai_token_cap: "Request exceeded token safety caps.",
  ai_retries_exhausted: "Provider retries exhausted.",
};

export function StudioErrorBanner({ code }: { code: string | null | undefined }) {
  if (!code) return null;
  const message = ERROR_COPY[code] ?? `Action failed (${code}).`;
  return (
    <div
      role="alert"
      className="rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger"
    >
      {message}
    </div>
  );
}

export function CreditIndicator({ snapshot }: { snapshot: CreditSnapshot }) {
  if (!snapshot.available) {
    return (
      <div className="flex flex-wrap items-center gap-2 text-sm text-ink-muted" role="status">
        <Badge variant="warning">Credits unavailable</Badge>
        <span>
          {snapshot.reason === "supabase_unconfigured"
            ? "Database keys missing."
            : "Credits ledger not reachable."}
        </span>
        {!snapshot.openaiConfigured ? (
          <Badge variant="warning">AI provider unavailable</Badge>
        ) : (
          <Badge variant="success">AI provider ready</Badge>
        )}
      </div>
    );
  }

  const available = snapshot.account.balance - snapshot.account.reserved;
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm" role="status">
      <Badge variant={available > 0 ? "success" : "warning"}>
        {available} credit{available === 1 ? "" : "s"} available
      </Badge>
      <span className="text-ink-muted">
        Balance {snapshot.account.balance} · reserved {snapshot.account.reserved}
      </span>
      {!snapshot.openaiConfigured ? (
        <Badge variant="warning">AI provider unavailable</Badge>
      ) : (
        <Badge variant="success">AI provider ready</Badge>
      )}
    </div>
  );
}

export function StudioSubnav({ current }: { current: "catalog" | "history" | "usage" }) {
  const items = [
    { id: "catalog" as const, href: "/app/creator/studio", label: "Tools" },
    { id: "history" as const, href: "/app/creator/studio/history", label: "History" },
    { id: "usage" as const, href: "/app/creator/studio/usage", label: "Usage" },
  ];
  return (
    <nav aria-label="AI Studio" className="flex flex-wrap gap-1 border-b border-border pb-0 text-sm">
      {items.map((item) => {
        const active = current === item.id;
        return (
          <Link
            key={item.id}
            href={item.href}
            className={
              active
                ? "-mb-px border-b-2 border-brand px-3 py-2 font-medium text-ink"
                : "-mb-px border-b-2 border-transparent px-3 py-2 text-ink-muted hover:text-ink"
            }
            aria-current={active ? "page" : undefined}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function StudioShell({
  title,
  description,
  snapshot,
  current,
  error,
  children,
}: {
  title: string;
  description?: string;
  snapshot: CreditSnapshot;
  current: "catalog" | "history" | "usage";
  error?: string | null;
  children: ReactNode;
}) {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <PageHeader title={title} description={description} />
        <CreditIndicator snapshot={snapshot} />
      </div>
      <StudioSubnav current={current} />
      <StudioErrorBanner code={error} />
      {children}
    </div>
  );
}
