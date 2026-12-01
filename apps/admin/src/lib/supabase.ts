import { cookies } from "next/headers";
import { createServerSupabaseClient } from "@growexa/auth/supabase/server";
import { adminServerEnv } from "@growexa/env/admin";
import { isSupabaseConfigured } from "@growexa/auth";

export function getAdminSupabaseConfig() {
  const env = adminServerEnv();
  return {
    url: env.NEXT_PUBLIC_SUPABASE_URL,
    anonKey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    serviceRoleKey: env.SUPABASE_SERVICE_ROLE_KEY,
  };
}

export function adminSupabaseReady() {
  return isSupabaseConfigured(getAdminSupabaseConfig());
}

export async function createAdminSupabase() {
  const cookieStore = await cookies();
  return createServerSupabaseClient(getAdminSupabaseConfig(), {
    getAll() {
      return cookieStore.getAll();
    },
    set(name, value, options) {
      try {
        cookieStore.set(name, value, options);
      } catch {
        // ignore in RSC
      }
    },
  });
}
