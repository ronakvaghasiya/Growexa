"use client";

import * as React from "react";
import { Button } from "@growexa/ui";

export function SupportTicketForm({
  action,
}: {
  action: (formData: FormData) => Promise<{ ok: boolean; error?: string; ticketId?: string }>;
}) {
  const [pending, setPending] = React.useState(false);
  const [done, setDone] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  return (
    <form
      className="max-w-lg space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        setPending(true);
        setError(null);
        void action(fd)
          .then((r) => {
            if (r.ok) {
              setDone(true);
              e.currentTarget.reset();
            } else {
              setError(r.error ?? "save_failed");
            }
          })
          .finally(() => setPending(false));
      }}
    >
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

      {error ? (
        <p className="text-sm text-danger" role="alert">
          Could not create ticket. Check your connection and try again.
        </p>
      ) : null}
      {done ? (
        <p className="text-sm text-ink" role="status">
          Ticket submitted. Replies appear here and in Notifications.
        </p>
      ) : null}

      <Button type="submit" size="sm" disabled={pending}>
        {pending ? "Submitting…" : "Submit ticket"}
      </Button>
    </form>
  );
}
