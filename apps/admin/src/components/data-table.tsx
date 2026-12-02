import { cn } from "@growexa/ui";

export function DataTable({
  columns,
  rows,
  empty,
  dense = true,
}: {
  columns: { key: string; label: string; className?: string }[];
  rows: Record<string, React.ReactNode>[];
  empty?: string;
  dense?: boolean;
}) {
  if (rows.length === 0) {
    return (
      <div
        className="rounded-md border border-dashed border-border bg-bg-muted/30 px-4 py-10 text-center"
        role="status"
      >
        <p className="text-sm text-ink-muted">{empty ?? "No rows."}</p>
      </div>
    );
  }

  const cellPad = dense ? "px-2.5 py-1.5" : "px-3 py-2";

  return (
    <div className="w-full overflow-x-auto rounded-md border border-border bg-bg-elevated">
      <table className="min-w-full text-left text-sm">
        <thead className="sticky top-0 z-[1] border-b border-border bg-bg-muted text-ink-muted">
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                className={cn(
                  cellPad,
                  "text-xs font-semibold uppercase tracking-wide",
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
                <td key={col.key} className={cn(cellPad, "align-middle text-ink", col.className)}>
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
  if (pages <= 1) {
    return total > 0 ? (
      <p className="mt-3 text-xs text-ink-muted">
        {total} row{total === 1 ? "" : "s"}
      </p>
    ) : null;
  }

  function href(p: number) {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(query ?? {})) {
      if (v) params.set(k, v);
    }
    params.set("page", String(p));
    return `${basePath}?${params.toString()}`;
  }

  return (
    <nav className="mt-3 flex items-center gap-3 text-sm" aria-label="Pagination">
      {page > 1 ? (
        <a className="text-ink underline-offset-2 hover:underline" href={href(page - 1)}>
          Previous
        </a>
      ) : (
        <span className="text-ink-muted">Previous</span>
      )}
      <span className="text-ink-muted">
        Page {page} of {pages} · {total} total
      </span>
      {page < pages ? (
        <a className="text-ink underline-offset-2 hover:underline" href={href(page + 1)}>
          Next
        </a>
      ) : (
        <span className="text-ink-muted">Next</span>
      )}
    </nav>
  );
}
