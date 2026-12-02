import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { rateLimitKey, takeRateLimitToken } from "@growexa/security/rate-limit";
import {
  defaultOptionalConsentChecked,
  recordConsent,
} from "@growexa/security/privacy";

export type ContactIntent =
  | "pilot"
  | "demo"
  | "waitlist"
  | "services"
  | "resources"
  | "general";
export type ContactSegment = "agency" | "business" | "creator" | "brand" | "other";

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

type StoredEnquiry = ContactPayload & {
  id: string;
  createdAt: string;
  ipHash?: string;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DUPLICATE_WINDOW_MS = 15 * 60 * 1000;

function storagePath(): string {
  return (
    process.env.CONTACT_STORAGE_PATH ??
    path.join(process.cwd(), ".data", "enquiries.json")
  );
}

function validate(payload: ContactPayload): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!payload.name.trim() || payload.name.trim().length < 2) {
    errors.name = "Enter your name (at least 2 characters).";
  }
  if (!payload.email.trim() || !EMAIL_RE.test(payload.email.trim())) {
    errors.email = "Enter a valid email address.";
  }
  if (payload.phone && payload.phone.replace(/\D/g, "").length < 8) {
    errors.phone = "Phone looks too short. Include country code if possible.";
  }
  if (!payload.message.trim() || payload.message.trim().length < 10) {
    errors.message = "Tell us a bit more (at least 10 characters).";
  }
  if (!payload.consent) {
    errors.consent = "Consent is required to submit an enquiry.";
  }
  return errors;
}

async function readStore(): Promise<StoredEnquiry[]> {
  try {
    const raw = await readFile(storagePath(), "utf8");
    const parsed = JSON.parse(raw) as StoredEnquiry[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeStore(rows: StoredEnquiry[]): Promise<void> {
  const file = storagePath();
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, `${JSON.stringify(rows, null, 2)}\n`, "utf8");
}

/** Exported for UI — optional marketing must stay unchecked by default. */
export const optionalMarketingConsentDefault = defaultOptionalConsentChecked();

export async function submitContact(payload: ContactPayload): Promise<ContactResult> {
  // Spam honeypot
  if (payload.companyWebsite && payload.companyWebsite.trim().length > 0) {
    return { ok: true, id: "ignored", delivery: "file" };
  }

  const fieldErrors = validate(payload);
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, error: "Please fix the highlighted fields.", fieldErrors };
  }

  const normalized: ContactPayload = {
    ...payload,
    name: payload.name.trim(),
    email: payload.email.trim().toLowerCase(),
    phone: payload.phone?.trim() || undefined,
    message: payload.message.trim(),
    companyWebsite: undefined,
  };

  const rl = takeRateLimitToken(
    rateLimitKey({ scope: "contact", userId: normalized.email }),
    5,
    15 * 60 * 1000,
  );
  if (!rl.allowed) {
    return {
      ok: false,
      error: "Too many enquiries from this email. Please wait before trying again.",
    };
  }

  // Required contact consent only — records versioned evidence; no optional precheck.
  recordConsent({
    organizationId: process.env.CONTACT_CRM_ORG_ID?.trim() || "public-website",
    subjectId: normalized.email,
    purpose: "product_updates",
    granted: true,
    policyVersion: "privacy-draft-2026-12-01",
    source: "website_contact",
    evidence: "required_enquiry_consent",
  });

  const existing = await readStore();
  const now = Date.now();
  const duplicate = existing.find(
    (row) =>
      row.email === normalized.email &&
      now - new Date(row.createdAt).getTime() < DUPLICATE_WINDOW_MS,
  );
  if (duplicate) {
    return {
      ok: false,
      error: "We already received a recent enquiry from this email. Please wait before sending another.",
    };
  }

  const record: StoredEnquiry = {
    ...normalized,
    id: `enq_${now.toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date(now).toISOString(),
  };

  const crmIngest = process.env.CONTACT_CRM_INGEST_URL;
  const crmOrgId = process.env.CONTACT_CRM_ORG_ID;
  const crmSecret = process.env.CONTACT_CRM_INGEST_SECRET;
  if (crmIngest && crmOrgId && crmSecret) {
    const payload = {
      full_name: normalized.name,
      email: normalized.email,
      phone: normalized.phone,
      source: `website_${normalized.intent}`,
      notes: normalized.message,
      consent: true,
      external_id: record.id,
    };
    const body = JSON.stringify(payload);
    const res = await fetch(crmIngest, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-growexa-org-id": crmOrgId,
        "x-growexa-ingest-secret": crmSecret,
        "x-growexa-idempotency-key": record.id,
      },
      body,
    });
    if (!res.ok) {
      return { ok: false, error: "Delivery failed. Try again shortly or email us directly." };
    }
    await writeStore([...existing, record]);
    return { ok: true, id: record.id, delivery: "webhook" };
  }

  const webhook = process.env.CONTACT_WEBHOOK_URL;
  if (webhook) {
    const res = await fetch(webhook, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(record),
    });
    if (!res.ok) {
      return { ok: false, error: "Delivery failed. Try again shortly or email us directly." };
    }
    // Still persist locally for ops redundancy when possible
    await writeStore([...existing, record]);
    return { ok: true, id: record.id, delivery: "webhook" };
  }

  await writeStore([...existing, record]);
  return { ok: true, id: record.id, delivery: "file" };
}
