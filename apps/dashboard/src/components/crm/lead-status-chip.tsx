import { Badge } from "@growexa/ui";
import {
  leadStatusBadgeVariant,
  leadStatusLabel,
  type LeadStatus,
} from "@/lib/crm/lead-status";

export function LeadStatusChip({ status }: { status: LeadStatus | string }) {
  const s = status as LeadStatus;
  return <Badge variant={leadStatusBadgeVariant(s)}>{leadStatusLabel(s)}</Badge>;
}
