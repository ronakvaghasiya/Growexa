export type DeliveryStatus =
  | "received"
  | "queued"
  | "sent"
  | "delivered"
  | "read"
  | "failed"
  | "denied"
  | "eligible";

export type InboxMessage = {
  id: string;
  organizationId: string;
  conversationId: string;
  direction: "inbound" | "outbound";
  body: string | null;
  deliveryStatus: DeliveryStatus;
  createdAt: number;
  providerMessageId?: string | null;
};

export type InboxConversation = {
  id: string;
  organizationId: string;
  waUserId: string;
  status: "open" | "closed" | "archived";
  handoverState: "bot" | "queued" | "human" | "resolved";
  lastMessageAt: number | null;
};

export type PaginatedMessages = {
  items: InboxMessage[];
  nextCursor: number | null;
  hasMore: boolean;
};

/** Tenant-scoped pagination — never cross org. */
export function listConversationsForOrg(
  conversations: InboxConversation[],
  organizationId: string,
): InboxConversation[] {
  return conversations
    .filter((c) => c.organizationId === organizationId)
    .sort((a, b) => (b.lastMessageAt ?? 0) - (a.lastMessageAt ?? 0));
}

export function paginateMessages(
  messages: InboxMessage[],
  input: {
    organizationId: string;
    conversationId: string;
    cursor?: number | null;
    limit?: number;
  },
): PaginatedMessages {
  const limit = Math.min(Math.max(input.limit ?? 50, 1), 100);
  const scoped = messages
    .filter(
      (m) =>
        m.organizationId === input.organizationId && m.conversationId === input.conversationId,
    )
    .sort((a, b) => b.createdAt - a.createdAt);

  const after = input.cursor ?? Number.POSITIVE_INFINITY;
  const page = scoped.filter((m) => m.createdAt < after).slice(0, limit);
  const nextCursor = page.length === limit ? page[page.length - 1]!.createdAt : null;
  return {
    items: page,
    nextCursor,
    hasMore: nextCursor != null,
  };
}

export function applyDeliveryReceipt(
  message: InboxMessage,
  status: DeliveryStatus,
): InboxMessage {
  const order: DeliveryStatus[] = ["queued", "sent", "delivered", "read"];
  const currentIdx = order.indexOf(message.deliveryStatus);
  const nextIdx = order.indexOf(status);
  if (status === "failed" || status === "denied") {
    return { ...message, deliveryStatus: status };
  }
  if (nextIdx >= 0 && (currentIdx < 0 || nextIdx >= currentIdx)) {
    return { ...message, deliveryStatus: status };
  }
  return message;
}

/** Redact phone-like / PII-ish content for logs. */
export function redactMessageForLog(body: string | null): string {
  if (!body) return "";
  return body
    .replace(/\+?\d[\d\s-]{7,}\d/g, "[phone]")
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[email]")
    .slice(0, 200);
}
