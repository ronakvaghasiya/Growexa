const MESSAGE_RATE_LIMIT = 30;

export function canAccessThread(input: {
  isParticipant: boolean;
  visibility: "participants" | "brand_only" | "creators_only";
  viewerRole: "owner" | "brand_reviewer" | "creator" | "agency_operator" | "observer";
}): boolean {
  if (!input.isParticipant) return false;
  if (input.visibility === "participants") return true;
  if (input.visibility === "brand_only") {
    return (
      input.viewerRole === "owner" ||
      input.viewerRole === "brand_reviewer" ||
      input.viewerRole === "agency_operator"
    );
  }
  return input.viewerRole === "creator";
}

/** Strip trivial HTML / scripts — keep plain text for scaffolding. */
export function sanitizeMessageBody(body: string): string {
  let out = body.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "").replace(/<[^>]*>/g, "");
  // Drop C0 controls except tab/newline/carriage-return
  out = [...out]
    .filter((ch) => {
      const code = ch.charCodeAt(0);
      return code === 9 || code === 10 || code === 13 || code >= 32;
    })
    .join("");
  return out.trim();
}

export function validateMessageDraft(input: { body?: string }):
  | { ok: true; value: { body: string } }
  | { ok: false; error: string } {
  if (typeof input.body !== "string") return { ok: false, error: "invalid_body" };
  const body = sanitizeMessageBody(input.body);
  if (!body || body.length > 8000) return { ok: false, error: "invalid_body" };
  return { ok: true, value: { body } };
}

export function isMessageRateLimited(input: {
  recentMessageCount: number;
  limit?: number;
}): boolean {
  return input.recentMessageCount >= (input.limit ?? MESSAGE_RATE_LIMIT);
}

export function validateAbuseReport(input: { reason?: string }):
  | { ok: true; value: { reason: string } }
  | { ok: false; error: string } {
  const reason = typeof input.reason === "string" ? input.reason.trim() : "";
  if (!reason || reason.length > 1000) return { ok: false, error: "invalid_reason" };
  return { ok: true, value: { reason } };
}
