/** Pure formatters for admin tables — no invented aggregates. */

export function formatInrMinor(amountMinor: number | null | undefined, currency = "INR"): string {
  if (amountMinor == null || !Number.isFinite(amountMinor)) return "—";
  const major = amountMinor / 100;
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(major);
  } catch {
    return `${currency} ${(amountMinor / 100).toFixed(2)}`;
  }
}

export function formatBps(bps: number | null | undefined): string {
  if (bps == null || !Number.isFinite(bps)) return "—";
  return `${(bps / 100).toFixed(2)}%`;
}

export function formatIso(value: string | null | undefined): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toISOString().replace("T", " ").slice(0, 19) + "Z";
}

export function shortId(id: string | null | undefined, keep = 8): string {
  if (!id) return "—";
  if (id.length <= keep + 4) return id;
  return `${id.slice(0, keep)}…`;
}
