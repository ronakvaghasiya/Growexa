"use server";

import {
  submitContact,
  type ContactIntent,
  type ContactResult,
  type ContactSegment,
} from "../../lib/contact";

const intents = new Set([
  "pilot",
  "demo",
  "pricing",
  "waitlist",
  "services",
  "resources",
  "general",
]);
const segments = new Set(["agency", "business", "creator", "brand", "other"]);

export async function submitEnquiryAction(formData: FormData): Promise<ContactResult> {
  const intentRaw = String(formData.get("intent") ?? "general");
  const segmentRaw = String(formData.get("segment") ?? "other");

  const preferredTime = String(formData.get("preferredTime") ?? "").trim().slice(0, 120);
  const baseMessage = String(formData.get("message") ?? "");
  const message = preferredTime
    ? `${baseMessage}\n\n[Preferred demo window — IST preference only, not a confirmed booking]: ${preferredTime}`
    : baseMessage;

  return submitContact({
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
    phone: String(formData.get("phone") ?? "") || undefined,
    message,
    consent: formData.get("consent") === "yes",
    companyWebsite: String(formData.get("companyWebsite") ?? ""),
    intent: (intents.has(intentRaw) ? intentRaw : "general") as ContactIntent,
    segment: (segments.has(segmentRaw) ? segmentRaw : "other") as ContactSegment,
  });
}
