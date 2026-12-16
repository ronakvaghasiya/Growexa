"use client";

import * as React from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@growexa/ui";
import { createSupportTicketFormAction } from "@/lib/support/actions";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="sm" disabled={pending}>
      {pending ? "Submitting…" : "Submit ticket"}
    </Button>
  );
}

export function SupportTicketForm({
  submitted = false,
  errorCode = null,
}: {
  /** Shown after progressive-enhancement redirect */
  submitted?: boolean;
  errorCode?: string | null;
  /** Kept for call-site compat; form uses createSupportTicketFormAction */
  action?: (formData: FormData) => Promise<{ ok: boolean; error?: string; ticketId?: string }>;
}) {
  return (
    <form className="max-w-lg space-y-3" action={createSupportTicketFormAction}>
      <label className="block text-sm font-medium" htmlFor="st-subject">
        Subject
      </label>
      <input
        id="st-subject"
        name="subject"
        required
        maxLength={200}
        className="flex h-10 w-full rounded-md border border-border bg-bg-elevated px-3 text-sm"
        placeholder="Short summary"
      />

      <label className="block text-sm font-medium" htmlFor="st-priority">
        Priority
      </label>
      <select
        id="st-priority"
        name="priority"
        className="flex h-10 w-full rounded-md border border-border bg-bg-elevated px-3 text-sm"
        defaultValue="normal"
      >
        <option value="low">Low</option>
        <option value="normal">Normal</option>
        <option value="high">High</option>
      </select>

      <label className="block text-sm font-medium" htmlFor="st-body">
        Details
      </label>
      <textarea
        id="st-body"
        name="body"
        required
        maxLength={8000}
        rows={5}
        className="w-full rounded-md border border-border bg-bg-elevated px-3 py-2 text-sm"
        placeholder="What do you need help with?"
      />

      {errorCode ? (
        <p className="text-sm text-danger" role="alert">
          Could not create ticket. Check your connection and try again.
        </p>
      ) : null}
      {submitted ? (
        <p className="text-sm text-ink" role="status">
          Ticket submitted. Replies appear here and in Notifications.
        </p>
      ) : null}

      <SubmitButton />
    </form>
  );
}
