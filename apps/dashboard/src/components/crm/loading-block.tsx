export function CrmLoadingBlock({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="space-y-4" role="status" aria-live="polite" aria-label={label}>
      <div className="h-8 w-48 animate-pulse rounded-md bg-bg-muted" />
      <div className="h-24 animate-pulse rounded-md border border-border bg-bg-elevated" />
      <div className="h-40 animate-pulse rounded-md border border-border bg-bg-elevated" />
      <span className="sr-only">{label}</span>
    </div>
  );
}
