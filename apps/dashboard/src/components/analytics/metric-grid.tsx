import type { MetricValue } from "@growexa/analytics";

export function MetricGrid({ metrics }: { metrics: MetricValue[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {metrics.map((m) => (
        <div key={m.key} className="border-b border-border py-2">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-sm text-ink-muted">{m.key}</span>
            <span className="text-xs uppercase tracking-wide text-ink-muted">{m.provenance}</span>
          </div>
          <div className="font-display text-2xl font-semibold">
            {m.value == null ? "—" : formatMetric(m)}
          </div>
          <p className="mt-1 text-xs text-ink-muted">
            source: {m.source}
            {m.asOf ? ` · as of ${m.asOf}` : ""}
          </p>
        </div>
      ))}
    </div>
  );
}

function formatMetric(m: MetricValue): string {
  if (m.value == null) return "—";
  if (m.unit === "ratio") return `${Math.round(m.value * 1000) / 10}%`;
  if (m.unit === "minor_units") return String(m.value);
  return String(m.value);
}
