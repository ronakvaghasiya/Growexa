/** Client-safe contact types/labels — no Node imports. */

export type ContactIntent =
  | "pilot"
  | "demo"
  | "pricing"
  | "waitlist"
  | "services"
  | "resources"
  | "general";

export type ContactSegment = "agency" | "business" | "creator" | "brand" | "other";

export const CONTACT_INTENT_LABELS: Record<ContactIntent, string> = {
  demo: "Book a demo",
  pricing: "Pricing / quote request",
  pilot: "Paid pilot interest",
  waitlist: "Join waitlist",
  services: "Implementation services",
  resources: "Resources / checklist",
  general: "General enquiry",
};

export const CONTACT_SEGMENT_LABELS: Record<ContactSegment, string> = {
  agency: "Agency",
  business: "Business",
  creator: "Creator",
  brand: "Brand",
  other: "Other",
};

export type ContactPayload = {
  name: string;
  email: string;
  phone?: string;
  segment: ContactSegment;
  intent: ContactIntent;
  message: string;
  consent: boolean;
  /** Honeypot — must be empty. */
  companyWebsite?: string;
};

export type ContactResult =
  | { ok: true; id: string; delivery: "file" | "webhook" }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };
