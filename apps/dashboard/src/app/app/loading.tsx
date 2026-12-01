export default function AppLoading() {
  return (
    <div className="space-y-4" role="status" aria-live="polite" aria-busy="true">
      <p className="sr-only">Loading dashboard</p>
      <div className="h-8 w-48 animate-pulse rounded-md bg-bg-muted" />
      <div className="h-4 w-full max-w-md animate-pulse rounded-md bg-bg-muted" />
      <div className="mt-6 space-y-3">
        <div className="h-24 animate-pulse rounded-lg bg-bg-muted" />
        <div className="h-24 animate-pulse rounded-lg bg-bg-muted" />
        <div className="h-24 animate-pulse rounded-lg bg-bg-muted" />
      </div>
    </div>
  );
}
