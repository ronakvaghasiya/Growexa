import { cn } from "@growexa/ui";

export function DataTable({
  columns,
  rows,
  empty,
  caption = "Results",
}: {
  columns: { key: string; label: string; className?: string }[];
  rows: Record<string, React.ReactNode>[];
  empty?: string;
  caption?: string;
}) {
  if (rows.length === 0) {
    return <p className="text-sm text-ink-muted">{empty ?? "No rows."}</p>;
  }

  return (
    <div className="w-full overflow-x-auto rounded-md border border-border bg-bg-elevated">
      <table className="min-w-full text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="sticky top-0 z-[1] border-b border-border bg-bg-muted text-ink-muted">
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                scope="col"
                className={cn(
                  "px-2.5 py-1.5 text-xs font-semibold uppercase tracking-wide",
                  col.className,
                )}
              >
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, idx) => (
            <tr
              key={idx}
              className={cn(
                "border-t border-border/80 transition-colors hover:bg-bg-muted/50",
                idx % 2 === 1 && "bg-bg-muted/25",
              )}
            >
              {columns.map((col) => (
                <td key={col.key} className={cn("px-2.5 py-1.5 align-middle text-ink", col.className)}>
                  {row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Pagination({
  page,
  total,
  pageSize,
  basePath,
  query,
}: {
  page: number;
  total: number;
  pageSize: number;
  basePath: string;
  query?: Record<string, string | undefined>;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;

  function href(p: number) {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(query ?? {})) {
      if (v) params.set(k, v);
    }
    params.set("page", String(p));
    return `${basePath}?${params.toString()}`;
  }

  const linkClass =
    "text-ink underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus";

  return (
    <nav className="mt-4 flex items-center gap-3 text-sm" aria-label="Pagination">
      {page > 1 ? (
        <a className={linkClass} href={href(page - 1)}>
          Previous
        </a>
      ) : (
        <span className="text-ink-muted" aria-disabled="true">
          Previous
        </span>
      )}
      <span className="text-ink-muted" aria-live="polite">
        Page {page} of {pages} · {total} total
      </span>
      {page < pages ? (
        <a className={linkClass} href={href(page + 1)}>
          Next
        </a>
      ) : (
        <span className="text-ink-muted" aria-disabled="true">
          Next
        </span>
      )}
    </nav>
  );
}
