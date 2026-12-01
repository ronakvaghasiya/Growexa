import { isLeadStatus, type LeadStatus } from "./lead-status";

export type LeadWriteInput = {
  fullName?: string | null;
  email?: string | null;
  phone?: string | null;
  source?: string | null;
  status?: string | null;
  notes?: string | null;
  nextAction?: string | null;
  nextActionDueAt?: string | null;
  ownerUserId?: string | null;
  consent?: boolean;
  consentSource?: string | null;
  emailSuppressed?: boolean;
};

export type LeadFieldErrors = Partial<Record<keyof LeadWriteInput | "form", string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/i;
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function validateLeadWrite(
  input: LeadWriteInput,
  opts?: { requireIdentity?: boolean },
): { ok: true; value: NormalizedLeadWrite } | { ok: false; errors: LeadFieldErrors } {
  const errors: LeadFieldErrors = {};
  const fullName = input.fullName?.trim() || null;
  const email = input.email?.trim().toLowerCase() || null;
  const phone = input.phone?.trim() || null;
  const source = input.source?.trim() || null;
  const notes = input.notes?.trim() || null;
  const nextAction = input.nextAction?.trim() || null;
  const consentSource = input.consentSource?.trim() || null;

  if (fullName && fullName.length > 160) errors.fullName = "Name too long";
  if (email && !EMAIL_RE.test(email)) errors.email = "Invalid email";
  if (email && email.length > 320) errors.email = "Email too long";
  if (phone && phone.length > 40) errors.phone = "Phone too long";
  if (source && source.length > 80) errors.source = "Source too long";
  if (notes && notes.length > 4000) errors.notes = "Notes too long";
  if (nextAction && nextAction.length > 240) errors.nextAction = "Next action too long";
  if (consentSource && consentSource.length > 80) errors.consentSource = "Consent source too long";

  let status: LeadStatus | undefined;
  if (input.status != null && input.status !== "") {
    if (!isLeadStatus(input.status)) errors.status = "Invalid status";
    else status = input.status;
  }

  let nextActionDueAt: string | null = null;
  if (input.nextActionDueAt) {
    const d = new Date(input.nextActionDueAt);
    if (Number.isNaN(d.getTime())) errors.nextActionDueAt = "Invalid due date";
    else nextActionDueAt = d.toISOString();
  }

  let ownerUserId: string | null = null;
  if (input.ownerUserId) {
    if (!UUID_RE.test(input.ownerUserId)) errors.ownerUserId = "Invalid owner";
    else ownerUserId = input.ownerUserId;
  }

  if (opts?.requireIdentity !== false && !fullName && !email) {
    errors.form = "Name or email is required";
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    value: {
      fullName,
      email,
      phone,
      source,
      status,
      notes,
      nextAction,
      nextActionDueAt,
      ownerUserId,
      consent: Boolean(input.consent),
      consentSource,
      emailSuppressed: Boolean(input.emailSuppressed),
    },
  };
}

export type NormalizedLeadWrite = {
  fullName: string | null;
  email: string | null;
  phone: string | null;
  source: string | null;
  status?: LeadStatus;
  notes: string | null;
  nextAction: string | null;
  nextActionDueAt: string | null;
  ownerUserId: string | null;
  consent: boolean;
  consentSource: string | null;
  emailSuppressed: boolean;
};
