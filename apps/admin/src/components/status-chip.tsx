import { Badge } from "@growexa/ui";

const SUCCESS = new Set([
  "active",
  "complete",
  "completed",
  "paid",
  "settled",
  "success",
  "succeeded",
  "enabled",
  "approved",
  "live",
  "verified",
  "published",
  "recorded",
  "grant",
  "sent",
  "ok",
]);
const WARNING = new Set([
  "paused",
  "pending",
  "invited",
  "incomplete",
  "requested",
  "processing",
  "draft",
  "gated",
  "reserved",
  "unavailable",
  "estimated",
  "derived",
  "skipped",
  "inactive",
  "queued",
  "manual",
]);
const DANGER = new Set([
  "disabled",
  "revoked",
  "failed",
  "canceled",
  "cancelled",
  "void",
  "voided",
  "rejected",
  "denied",
  "archived",
]);

/** Dense status chip for admin tables — maps known statuses to Badge variants. */
export function StatusChip({ value }: { value: string | null | undefined }) {
  const raw = (value ?? "—").trim() || "—";
  const key = raw.toLowerCase();
  const variant = SUCCESS.has(key)
    ? "success"
    : DANGER.has(key)
      ? "danger"
      : WARNING.has(key)
        ? "warning"
        : "muted";
  return <Badge variant={variant}>{raw}</Badge>;
}
