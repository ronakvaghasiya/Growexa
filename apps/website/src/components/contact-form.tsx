"use client";

import { useMemo, useState, useTransition } from "react";
import { useSearchParams } from "next/navigation";
import { Button, Input, Stack } from "@growexa/ui";
import { submitEnquiryAction } from "../app/contact/actions";
import {
  CONTACT_INTENT_LABELS,
  CONTACT_SEGMENT_LABELS,
  type ContactIntent,
  type ContactSegment,
} from "../lib/contact-types";

const intents: ContactIntent[] = [
  "demo",
  "pricing",
  "pilot",
  "waitlist",
  "services",
  "resources",
  "general",
];
const segments: ContactSegment[] = ["agency", "business", "creator", "brand", "other"];

export function ContactForm() {
  const params = useSearchParams();
  const initialIntent = useMemo(() => {
    const value = params.get("intent");
    return intents.includes(value as ContactIntent) ? (value as ContactIntent) : "demo";
  }, [params]);
  const initialSegment = useMemo(() => {
    const value = params.get("segment");
    return segments.includes(value as ContactSegment) ? (value as ContactSegment) : "agency";
  }, [params]);

  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [successId, setSuccessId] = useState<string | null>(null);

  function onSubmit(formData: FormData) {
    setError(null);
    setFieldErrors({});
    startTransition(() => {
      void (async () => {
        const result = await submitEnquiryAction(formData);
        if (!result.ok) {
          setError(result.error);
          setFieldErrors(result.fieldErrors ?? {});
          return;
        }
        setSuccessId(result.id);
      })();
    });
  }

  if (successId) {
    return (
      <div
        className="rounded-lg border border-border bg-bg-elevated p-6"
        role="status"
        aria-live="polite"
      >
        <h2 className="font-display text-2xl font-semibold text-ink">Thanks — enquiry received</h2>
        <p className="mt-3 text-sm text-ink-muted">
          We stored your request{successId === "ignored" ? "" : ` (ref ${successId})`}. A human will
          follow up using the contact details you provided. This is not an automated booking
          confirmation with a calendar slot.
        </p>
      </div>
    );
  }

  return (
    <form action={onSubmit} className="relative rounded-lg border border-border bg-bg-elevated p-6" noValidate>
      <Stack className="gap-5">
        <div>
          <label htmlFor="name" className="text-sm font-medium text-ink">
            Name
          </label>
          <Input
            id="name"
            name="name"
            autoComplete="name"
            required
            aria-invalid={!!fieldErrors.name}
            aria-describedby={fieldErrors.name ? "name-error" : undefined}
            className="mt-1.5"
          />
          {fieldErrors.name ? (
            <p id="name-error" className="mt-1 text-sm text-danger">
              {fieldErrors.name}
            </p>
          ) : null}
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="email" className="text-sm font-medium text-ink">
              Email
            </label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              aria-invalid={!!fieldErrors.email}
              aria-describedby={fieldErrors.email ? "email-error" : undefined}
              className="mt-1.5"
            />
            {fieldErrors.email ? (
              <p id="email-error" className="mt-1 text-sm text-danger">
                {fieldErrors.email}
              </p>
            ) : null}
          </div>
          <div>
            <label htmlFor="phone" className="text-sm font-medium text-ink">
              Phone <span className="font-normal text-ink-muted">(optional)</span>
            </label>
            <Input
              id="phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              aria-invalid={!!fieldErrors.phone}
              aria-describedby={fieldErrors.phone ? "phone-error" : undefined}
              className="mt-1.5"
            />
            {fieldErrors.phone ? (
              <p id="phone-error" className="mt-1 text-sm text-danger">
                {fieldErrors.phone}
              </p>
            ) : null}
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="segment" className="text-sm font-medium text-ink">
              Segment
            </label>
            <select
              id="segment"
              name="segment"
              defaultValue={initialSegment}
              className="mt-1.5 flex h-10 w-full rounded-md border border-border bg-bg-elevated px-3 text-sm text-ink focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              {segments.map((segment) => (
                <option key={segment} value={segment}>
                  {CONTACT_SEGMENT_LABELS[segment]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="intent" className="text-sm font-medium text-ink">
              Intent
            </label>
            <select
              id="intent"
              name="intent"
              defaultValue={initialIntent}
              className="mt-1.5 flex h-10 w-full rounded-md border border-border bg-bg-elevated px-3 text-sm text-ink focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              {intents.map((intent) => (
                <option key={intent} value={intent}>
                  {CONTACT_INTENT_LABELS[intent]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="preferredTime" className="text-sm font-medium text-ink">
            Preferred demo window{" "}
            <span className="font-normal text-ink-muted">(optional — IST)</span>
          </label>
          <Input
            id="preferredTime"
            name="preferredTime"
            placeholder="e.g. Tue–Thu afternoons IST"
            className="mt-1.5"
            maxLength={120}
          />
          <p className="mt-1 text-xs text-ink-muted">
            We use this as a preference note — not a confirmed calendar booking.
          </p>
        </div>

        <div>
          <label htmlFor="message" className="text-sm font-medium text-ink">
            What are you trying to solve?
          </label>
          <textarea
            id="message"
            name="message"
            required
            rows={5}
            aria-invalid={!!fieldErrors.message}
            aria-describedby={fieldErrors.message ? "message-error" : undefined}
            className="mt-1.5 w-full rounded-md border border-border bg-bg-elevated px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus"
          />
          {fieldErrors.message ? (
            <p id="message-error" className="mt-1 text-sm text-danger">
              {fieldErrors.message}
            </p>
          ) : null}
        </div>

        <div className="hidden" aria-hidden="true">
          <label htmlFor="companyWebsite">Company website</label>
          <input id="companyWebsite" name="companyWebsite" type="text" tabIndex={-1} autoComplete="off" />
        </div>

        <div>
          <label className="flex items-start gap-3 text-sm text-ink">
            <input
              type="checkbox"
              name="consent"
              value="yes"
              required
              className="mt-1 h-[18px] w-[18px] accent-[var(--color-brand)]"
              aria-invalid={!!fieldErrors.consent}
              aria-describedby={fieldErrors.consent ? "consent-error" : undefined}
            />
            <span>
              I agree Growexa may store this enquiry to respond. See the{" "}
              <a href="/privacy" className="text-brand underline-offset-2 hover:underline">
                Privacy Policy
              </a>{" "}
              (draft).
            </span>
          </label>
          {fieldErrors.consent ? (
            <p id="consent-error" className="mt-1 text-sm text-danger">
              {fieldErrors.consent}
            </p>
          ) : null}
        </div>

        {error ? (
          <p className="text-sm text-danger" role="alert">
            {error}
          </p>
        ) : null}

        <Button type="submit" size="lg" disabled={pending}>
          {pending ? "Sending…" : initialIntent === "demo" ? "Request demo" : "Submit enquiry"}
        </Button>
      </Stack>
    </form>
  );
}
