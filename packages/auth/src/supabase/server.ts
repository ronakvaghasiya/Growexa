import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { requireSupabasePublic, type SupabasePublicConfig, type SupabaseServerConfig } from "../config";

type CookieStore = {
  getAll: () => { name: string; value: string }[];
  set?: (name: string, value: string, options: CookieOptions) => void;
};

export function createServerSupabaseClient(
  config: Partial<SupabasePublicConfig>,
  cookieStore: CookieStore,
) {
  const { url, anonKey } = requireSupabasePublic(config);
  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set?.(name, value, options);
          }
        } catch {
          // Called from a Server Component — middleware will refresh sessions.
        }
      },
    },
  });
}

/** Service-role client — server-only, never import into client components. */
export function createServiceRoleClient(config: Partial<SupabaseServerConfig>) {
  const { url, anonKey } = requireSupabasePublic(config);
  if (!config.serviceRoleKey) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY is required for service-role operations and must stay server-only.",
    );
  }
  return createClient(url, config.serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      headers: {
        "X-Client-Info": "growexa-service-role",
      },
    },
  });
  // anonKey intentionally unused beyond require — keeps signature consistent
  void anonKey;
}
