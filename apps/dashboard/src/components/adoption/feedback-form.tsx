"use client";

import * as React from "react";
import { Button } from "@growexa/ui";

export function FeedbackForm({
  action,
}: {
  action: (formData: FormData) => Promise<{ ok: boolean; error?: string }>;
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
      <label className="block text-sm font-medium" htmlFor="fb-category">
        Category
      </label>
      <select
        id="fb-category"
        name="category"
        className="flex h-10 w-full rounded-md border border-border bg-bg-elevated px-3 text-sm"
        defaultValue="general"
      >
        <option value="general">General</option>
        <option value="ux">Experience</option>
        <option value="bug">Something broken</option>
        <option value="feature">Feature idea</option>
      </select>

      <label className="block text-sm font-medium" htmlFor="fb-rating">
        Rating (optional)
      </label>
      <select
        id="fb-rating"
        name="rating"
        className="flex h-10 w-full rounded-md border border-border bg-bg-elevated px-3 text-sm"
        defaultValue=""
      >
        <option value="">No rating</option>
        <option value="5">5 — excellent</option>
        <option value="4">4</option>
        <option value="3">3</option>
        <option value="2">2</option>
        <option value="1">1 — poor</option>
      </select>

      <label className="block text-sm font-medium" htmlFor="fb-message">
        Message
      </label>
      <textarea
        id="fb-message"
        name="message"
        required
        maxLength={4000}
        rows={5}
        className="w-full rounded-md border border-border bg-bg-elevated px-3 py-2 text-sm"
        placeholder="What should we improve?"
      />

      <label className="flex items-start gap-2 text-sm text-ink">
        <input type="checkbox" name="consent_contact" className="mt-1" />
        Growexa may contact me about this feedback.
      </label>
      <label className="flex items-start gap-2 text-sm text-ink">
        <input type="checkbox" name="consent_case_study" className="mt-1" />
        I consent to being asked later about a case study (not automatic publish).
      </label>

      {error ? (
        <p className="text-sm text-danger" role="alert">
          Could not save feedback. Try again.
        </p>
      ) : null}
      {done ? (
        <p className="text-sm text-ink" role="status">
          Thanks — feedback saved.
        </p>
      ) : null}

      <Button type="submit" size="sm" disabled={pending}>
        {pending ? "Sending…" : "Send feedback"}
      </Button>
    </form>
  );
}
