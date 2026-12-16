"use client";

import { useState, useTransition } from "react";
import { Badge } from "@growexa/ui";

export type ProfileEditorProps = {
  initial: {
    id?: string | null;
    displayName: string;
    headline: string;
    bio: string;
    niche: string;
    region: string;
    platforms: string;
    portfolioUrls: string;
    visibility: string;
    directoryOptIn: boolean;
    status: string;
  };
  catalogWriteAllowed: boolean;
  commercialLive: boolean;
};

export function ProfileEditor({ initial, catalogWriteAllowed, commercialLive }: ProfileEditorProps) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!catalogWriteAllowed) return;
    const fd = new FormData(e.currentTarget);
    const platforms = String(fd.get("platforms") ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const portfolioUrls = String(fd.get("portfolioUrls") ?? "")
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

    startTransition(async () => {
      setError(null);
      setMessage(null);
      const res = await fetch("/api/marketplace/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: fd.get("displayName"),
          headline: fd.get("headline") || null,
          bio: fd.get("bio") || null,
          niche: fd.get("niche") || null,
          region: fd.get("region") || null,
          platforms,
          portfolioUrls,
          visibility: fd.get("visibility"),
          directoryOptIn: fd.get("directoryOptIn") === "on",
          status: fd.get("status"),
          privateEmail: fd.get("privateEmail") || null,
          privatePhone: fd.get("privatePhone") || null,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string; ok?: boolean };
      if (!res.ok) {
        setError(json.error ?? "save_failed");
        return;
      }
      setMessage(
        commercialLive
          ? "Profile saved."
          : "Profile saved locally (catalog writes). Commercial marketplace publish still pending approval.",
      );
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4 border-y border-border py-6">
      {!catalogWriteAllowed ? (
        <p className="text-sm text-ink-muted">Profile editing is unavailable in this environment.</p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Badge variant={commercialLive ? "success" : "warning"}>
          {commercialLive ? "Commercial live" : "Local catalog writes"}
        </Badge>
      </div>
      <label className="block text-sm">
        <span className="text-ink-muted">Display name</span>
        <input
          name="displayName"
          required
          defaultValue={initial.displayName}
          disabled={!catalogWriteAllowed || pending}
          className="mt-1 w-full rounded-md border border-border bg-transparent px-3 py-2"
        />
      </label>
      <label className="block text-sm">
        <span className="text-ink-muted">Headline</span>
        <input
          name="headline"
          defaultValue={initial.headline}
          disabled={!catalogWriteAllowed || pending}
          className="mt-1 w-full rounded-md border border-border bg-transparent px-3 py-2"
        />
      </label>
      <label className="block text-sm">
        <span className="text-ink-muted">Bio</span>
        <textarea
          name="bio"
          rows={4}
          defaultValue={initial.bio}
          disabled={!catalogWriteAllowed || pending}
          className="mt-1 w-full rounded-md border border-border bg-transparent px-3 py-2"
        />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="text-ink-muted">Niche</span>
          <input
            name="niche"
            defaultValue={initial.niche}
            disabled={!catalogWriteAllowed || pending}
            className="mt-1 w-full rounded-md border border-border bg-transparent px-3 py-2"
          />
        </label>
        <label className="block text-sm">
          <span className="text-ink-muted">Region</span>
          <input
            name="region"
            defaultValue={initial.region}
            disabled={!catalogWriteAllowed || pending}
            className="mt-1 w-full rounded-md border border-border bg-transparent px-3 py-2"
          />
        </label>
      </div>
      <label className="block text-sm">
        <span className="text-ink-muted">Platforms (comma-separated)</span>
        <input
          name="platforms"
          defaultValue={initial.platforms}
          disabled={!catalogWriteAllowed || pending}
          className="mt-1 w-full rounded-md border border-border bg-transparent px-3 py-2"
        />
      </label>
      <label className="block text-sm">
        <span className="text-ink-muted">Portfolio URLs (one https URL per line)</span>
        <textarea
          name="portfolioUrls"
          rows={3}
          defaultValue={initial.portfolioUrls}
          disabled={!catalogWriteAllowed || pending}
          className="mt-1 w-full rounded-md border border-border bg-transparent px-3 py-2"
        />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="text-ink-muted">Visibility</span>
          <select
            name="visibility"
            defaultValue={initial.visibility}
            disabled={!catalogWriteAllowed || pending}
            className="mt-1 w-full rounded-md border border-border bg-transparent px-3 py-2"
          >
            <option value="private">Private</option>
            <option value="org">Organization</option>
            <option value="directory">Directory</option>
            <option value="public">Public</option>
          </select>
        </label>
        <label className="block text-sm">
          <span className="text-ink-muted">Status</span>
          <select
            name="status"
            defaultValue={initial.status}
            disabled={!catalogWriteAllowed || pending}
            className="mt-1 w-full rounded-md border border-border bg-transparent px-3 py-2"
          >
            <option value="draft">Draft</option>
            <option value="pending_review">Pending review</option>
            <option value="published">Published</option>
          </select>
        </label>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          name="directoryOptIn"
          defaultChecked={initial.directoryOptIn}
          disabled={!catalogWriteAllowed || pending}
        />
        Opt in to directory (requires published + directory/public visibility)
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="text-ink-muted">Private email (owner only)</span>
          <input
            name="privateEmail"
            type="email"
            disabled={!catalogWriteAllowed || pending}
            className="mt-1 w-full rounded-md border border-border bg-transparent px-3 py-2"
          />
        </label>
        <label className="block text-sm">
          <span className="text-ink-muted">Private phone (owner only)</span>
          <input
            name="privatePhone"
            disabled={!catalogWriteAllowed || pending}
            className="mt-1 w-full rounded-md border border-border bg-transparent px-3 py-2"
          />
        </label>
      </div>
      <button
        type="submit"
        disabled={!catalogWriteAllowed || pending}
        className="rounded-md bg-brand px-4 py-2 text-sm text-[#F7F6F2] disabled:opacity-50"
      >
        {pending ? "Saving…" : "Save profile"}
      </button>
      {message ? <p className="text-sm text-ink-muted">{message}</p> : null}
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
    </form>
  );
}
