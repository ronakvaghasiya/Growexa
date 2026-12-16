"use client";

import { useState, useTransition } from "react";

export function ServiceEditor({
  servicesAllowed,
}: {
  servicesAllowed: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!servicesAllowed) return;
    const fd = new FormData(e.currentTarget);
    const priceInr = Number(fd.get("priceInr"));
    const priceMinor = Math.round(priceInr * 100);
    const deliverables = String(fd.get("deliverables") ?? "")
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

    startTransition(async () => {
      setError(null);
      setMessage(null);
      const res = await fetch("/api/marketplace/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: fd.get("title"),
          description: fd.get("description") || null,
          deliverables,
          priceMinor,
          currency: "INR",
          status: fd.get("status") || "draft",
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(json.error ?? "save_failed");
        return;
      }
      setMessage("Service saved. Reload to refresh the list.");
      e.currentTarget.reset();
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3 border-y border-border py-6">
      <h2 className="font-display text-lg font-semibold">Add service</h2>
      <label className="block text-sm">
        <span className="text-ink-muted">Title</span>
        <input
          name="title"
          required
          disabled={!servicesAllowed || pending}
          className="mt-1 w-full rounded-md border border-border bg-transparent px-3 py-2"
        />
      </label>
      <label className="block text-sm">
        <span className="text-ink-muted">Description</span>
        <textarea
          name="description"
          rows={3}
          disabled={!servicesAllowed || pending}
          className="mt-1 w-full rounded-md border border-border bg-transparent px-3 py-2"
        />
      </label>
      <label className="block text-sm">
        <span className="text-ink-muted">Price (INR)</span>
        <input
          name="priceInr"
          type="number"
          min={1}
          step={1}
          required
          disabled={!servicesAllowed || pending}
          className="mt-1 w-full rounded-md border border-border bg-transparent px-3 py-2"
        />
      </label>
      <label className="block text-sm">
        <span className="text-ink-muted">Deliverables (one per line)</span>
        <textarea
          name="deliverables"
          rows={3}
          disabled={!servicesAllowed || pending}
          className="mt-1 w-full rounded-md border border-border bg-transparent px-3 py-2"
        />
      </label>
      <label className="block text-sm">
        <span className="text-ink-muted">Status</span>
        <select
          name="status"
          defaultValue="draft"
          disabled={!servicesAllowed || pending}
          className="mt-1 w-full rounded-md border border-border bg-transparent px-3 py-2"
        >
          <option value="draft">Draft</option>
          <option value="published">Published</option>
        </select>
      </label>
      <button
        type="submit"
        disabled={!servicesAllowed || pending}
        className="rounded-md bg-brand px-4 py-2 text-sm text-[#F7F6F2] disabled:opacity-50"
      >
        {pending ? "Saving…" : "Save service"}
      </button>
      {message ? <p className="text-sm text-ink-muted">{message}</p> : null}
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
    </form>
  );
}
