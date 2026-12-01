import type { Metadata } from "next";
import { Button, Input, Stack } from "@growexa/ui";
import { updateProfileAction } from "@/lib/profile-actions";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Profile settings" };

export default async function ProfileSettingsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const workspace = await requireDashboardWorkspace("/app/settings/profile");
  const params = await searchParams;
  const error = typeof params.error === "string" ? params.error : null;
  const saved = params.saved === "1";

  return (
    <Stack className="gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Profile</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Edit permitted fields only. Role and tenant IDs cannot be changed from this form.
        </p>
      </div>

      {saved ? (
        <p className="text-sm text-success" role="status">
          Profile saved.
        </p>
      ) : null}
      {error ? (
        <p className="text-sm text-danger" role="alert">
          {error === "invalid_display_name"
            ? "Display name must be 1–120 characters."
            : error === "invalid_avatar"
              ? "Avatar must be an https URL."
              : error === "supabase_unconfigured"
                ? "Supabase is not configured."
                : "Could not update profile."}
        </p>
      ) : null}

      <form action={updateProfileAction} className="max-w-lg space-y-4">
        <div className="space-y-2">
          <label className="text-sm font-medium" htmlFor="display_name">
            Display name
          </label>
          <Input
            id="display_name"
            name="display_name"
            defaultValue={workspace.displayName ?? ""}
            maxLength={120}
            autoComplete="name"
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium" htmlFor="avatar_url">
            Avatar URL
          </label>
          <Input
            id="avatar_url"
            name="avatar_url"
            type="url"
            inputMode="url"
            placeholder="https://"
            defaultValue={workspace.avatarUrl ?? ""}
            maxLength={500}
          />
          <p className="text-xs text-ink-muted">HTTPS only. Uploads are not enabled yet.</p>
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium" htmlFor="email">
            Email
          </label>
          <Input id="email" value={workspace.email ?? ""} disabled readOnly />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium" htmlFor="workspace_role">
            Workspace role
          </label>
          <Input
            id="workspace_role"
            value={`${workspace.active.organization.orgType} · ${workspace.active.role}`}
            disabled
            readOnly
          />
          <p className="text-xs text-ink-muted">Role and tenant are server-derived and not editable here.</p>
        </div>
        <Button type="submit">Save profile</Button>
      </form>
    </Stack>
  );
}
