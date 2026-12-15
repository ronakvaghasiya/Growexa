"use client";

import * as React from "react";
import { Button, Input } from "@growexa/ui";

type Result = {
  ok: boolean;
  answer?: string;
  gated?: boolean;
  error?: string;
  sources?: string[];
};

export function HelpAssistantForm({
  action,
}: {
  action: (formData: FormData) => Promise<Result>;
}) {
  const [pending, setPending] = React.useState(false);
  const [result, setResult] = React.useState<Result | null>(null);

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        setPending(true);
        void action(fd)
          .then(setResult)
          .finally(() => setPending(false));
      }}
    >
      <label className="block text-sm font-medium" htmlFor="help-question">
        Ask a question
      </label>
      <Input
        id="help-question"
        name="question"
        required
        maxLength={1000}
        placeholder="How does the Getting Started checklist work?"
        disabled={pending}
      />
      <Button type="submit" size="sm" disabled={pending}>
        {pending ? "Thinking…" : "Ask"}
      </Button>
      {result ? (
        <div
          className="rounded-md border border-border bg-bg-muted/40 p-3 text-sm"
          role="status"
          aria-live="polite"
        >
          {result.ok ? (
            <>
              {result.gated ? (
                <p className="mb-2 text-ink-muted">Provider gated — showing documentation only.</p>
              ) : null}
              <p className="whitespace-pre-wrap text-ink">{result.answer}</p>
              {result.sources && result.sources.length > 0 ? (
                <p className="mt-2 text-xs text-ink-muted">Sources: {result.sources.join(", ")}</p>
              ) : null}
            </>
          ) : (
            <p className="text-danger">
              {result.error === "ai_unavailable"
                ? "AI help is unavailable in this environment."
                : "Unable to answer right now. Try Help Centre search."}
            </p>
          )}
        </div>
      ) : null}
    </form>
  );
}
