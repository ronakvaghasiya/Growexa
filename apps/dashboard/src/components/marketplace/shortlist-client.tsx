"use client";

import { useState, useTransition } from "react";
import { Badge } from "@growexa/ui";

type DirItem = {
  id: string;
  displayName: string;
  niche: string | null;
  region: string | null;
};

export function ShortlistClient(props: {
  shortlistAllowed: boolean;
  commercialLive: boolean;
  existingIds: string[];
  directory: DirItem[];
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const existing = new Set(props.existingIds);

  function mutate(creatorProfileId: string, action: "add" | "remove") {
    if (!props.shortlistAllowed) return;
    startTransition(async () => {
      setError(null);
      setMessage(null);
      const res = await fetch("/api/marketplace/shortlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ creatorProfileId, action }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(json.error ?? "mutate_failed");
        return;
      }
      setMessage(action === "add" ? "Added to shortlist. Reload to refresh." : "Removed. Reload to refresh.");
    });
  }

  return (
    <div className="space-y-3">
      <Badge variant={props.commercialLive ? "success" : "warning"}>
        {props.commercialLive ? "Commercial live" : "Local catalog writes"}
      </Badge>
      {props.directory.length === 0 ? (
        <p className="text-sm text-ink-muted">
          Directory empty — no opted-in published creators to shortlist yet.
        </p>
      ) : (
        <ul className="divide-y divide-border border-y border-border">
          {props.directory.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
              <div>
                <p className="font-medium">{p.displayName}</p>
                <p className="text-ink-muted">
                  {p.niche ?? "—"} · {p.region ?? "—"}
                </p>
              </div>
              {existing.has(p.id) ? (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => mutate(p.id, "remove")}
                  className="rounded-md border border-border px-3 py-1.5 disabled:opacity-50"
                >
                  Remove
                </button>
              ) : (
                <button
                  type="button"
                  disabled={pending || !props.shortlistAllowed}
                  onClick={() => mutate(p.id, "add")}
                  className="rounded-md bg-brand px-3 py-1.5 text-[#F7F6F2] disabled:opacity-50"
                >
                  Shortlist
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {message ? <p className="text-sm text-ink-muted">{message}</p> : null}
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
    </div>
  );
}
