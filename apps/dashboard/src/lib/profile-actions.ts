"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createDashboardSupabase, dashboardSupabaseReady } from "./supabase";

const DISPLAY_NAME_MAX = 120;
const AVATAR_URL_MAX = 500;

function isSafeAvatarUrl(value: string): boolean {
  if (!value) return true;
  if (value.length > AVATAR_URL_MAX) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:";
  } catch {
    return false;
  }
}

export async function updateProfileAction(formData: FormData) {
  if (!dashboardSupabaseReady()) {
    redirect("/app/settings/profile?error=supabase_unconfigured");
  }

  // Ignore any attempted role / tenant mutation fields
  const displayName = String(formData.get("display_name") ?? "").trim();
  const avatarUrlRaw = String(formData.get("avatar_url") ?? "").trim();
  const avatarUrl = avatarUrlRaw === "" ? null : avatarUrlRaw;

  if (displayName && (displayName.length < 1 || displayName.length > DISPLAY_NAME_MAX)) {
    redirect("/app/settings/profile?error=invalid_display_name");
  }
  if (avatarUrl && !isSafeAvatarUrl(avatarUrl)) {
    redirect("/app/settings/profile?error=invalid_avatar");
  }

  const supabase = await createDashboardSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { error } = await supabase
    .from("profiles")
    .update({
      display_name: displayName || null,
      avatar_url: avatarUrl,
    })
    .eq("id", user.id);

  if (error) {
    redirect("/app/settings/profile?error=update_failed");
  }

  revalidatePath("/app", "layout");
  redirect("/app/settings/profile?saved=1");
}
