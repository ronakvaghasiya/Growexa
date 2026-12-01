export type FollowUpTemplateKey = "reminder" | "intro";

export type EmailSendInput = {
  toEmail: string;
  templateKey: FollowUpTemplateKey;
  leadName?: string | null;
  nextAction?: string | null;
  consentAt?: string | null;
  emailSuppressed: boolean;
};

export type EmailSendResult =
  | { ok: true; status: "sent" | "skipped"; provider: string; messageId?: string }
  | {
      ok: false;
      status: "suppressed" | "gated" | "failed";
      error: string;
      errorCode: string;
    };

const TEMPLATES: Record<FollowUpTemplateKey, { subject: string; body: (i: EmailSendInput) => string }> =
  {
    reminder: {
      subject: "Follow-up reminder from Growexa CRM",
      body: (i) =>
        `Hi${i.leadName ? ` ${i.leadName}` : ""},\n\nThis is a scheduled follow-up${
          i.nextAction ? `: ${i.nextAction}` : ""
        }.\n\n— Growexa`,
    },
    intro: {
      subject: "Thanks for reaching out",
      body: (i) =>
        `Hi${i.leadName ? ` ${i.leadName}` : ""},\n\nThanks for your enquiry. An operator will follow up shortly.\n\n— Growexa`,
    },
  };

type EnvMap = Record<string, string | undefined>;

export function isEmailProviderConfigured(env: EnvMap = process.env): boolean {
  return Boolean(env.RESEND_API_KEY && env.RESEND_API_KEY.trim().length > 0);
}

export function canSendFollowUpEmail(input: EmailSendInput): EmailSendResult | null {
  if (input.emailSuppressed) {
    return {
      ok: false,
      status: "suppressed",
      error: "Lead email suppressed",
      errorCode: "suppressed",
    };
  }
  if (!input.consentAt) {
    return {
      ok: false,
      status: "suppressed",
      error: "Consent required before transactional follow-up",
      errorCode: "no_consent",
    };
  }
  if (!input.toEmail.includes("@")) {
    return { ok: false, status: "failed", error: "Invalid recipient", errorCode: "invalid_to" };
  }
  return null;
}

export async function sendFollowUpEmail(
  input: EmailSendInput,
  opts?: { env?: EnvMap; fetchImpl?: typeof fetch },
): Promise<EmailSendResult> {
  const blocked = canSendFollowUpEmail(input);
  if (blocked) return blocked;

  const env = opts?.env ?? process.env;
  if (!isEmailProviderConfigured(env)) {
    return {
      ok: false,
      status: "gated",
      error: "Follow-up email gated — RESEND_API_KEY not configured",
      errorCode: "missing_key",
    };
  }

  const from = (env.GROWEXA_EMAIL_FROM || "noreply@growexa.local").trim();
  const template = TEMPLATES[input.templateKey];
  const fetchImpl = opts?.fetchImpl ?? fetch;

  try {
    const res = await fetchImpl("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [input.toEmail],
        subject: template.subject,
        text: template.body(input),
      }),
    });

    if (!res.ok) {
      return {
        ok: false,
        status: "failed",
        error: `Provider HTTP ${res.status}`,
        errorCode: "provider_error",
      };
    }

    const json = (await res.json()) as { id?: string };
    return { ok: true, status: "sent", provider: "resend", messageId: json.id };
  } catch {
    return { ok: false, status: "failed", error: "Provider error", errorCode: "provider_error" };
  }
}
