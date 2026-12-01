import { cookies } from "next/headers";
import { createServerSupabaseClient } from "@growexa/auth/supabase/server";
import { dashboardServerEnv } from "@growexa/env/dashboard";
import { isSupabaseConfigured } from "@growexa/auth";

export function getDashboardSupabaseConfig() {
  const env = dashboardServerEnv();
  return {
    url: env.NEXT_PUBLIC_SUPABASE_URL,
    anonKey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    serviceRoleKey: env.SUPABASE_SERVICE_ROLE_KEY,
  };
}

export function dashboardSupabaseReady() {
  return isSupabaseConfigured(getDashboardSupabaseConfig());
}

export async function createDashboardSupabase() {
  const cookieStore = await cookies();
  return createServerSupabaseClient(getDashboardSupabaseConfig(), {
    getAll() {
      return cookieStore.getAll();
    },
    set(name, value, options) {
      try {
        cookieStore.set(name, value, options);
      } catch {
        // Server Component — ignore
      }
    },
  });
}
