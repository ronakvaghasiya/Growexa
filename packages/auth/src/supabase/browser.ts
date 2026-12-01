import { createBrowserClient } from "@supabase/ssr";
import { requireSupabasePublic, type SupabasePublicConfig } from "../config";

export function createBrowserSupabaseClient(config: Partial<SupabasePublicConfig>) {
  const { url, anonKey } = requireSupabasePublic(config);
  return createBrowserClient(url, anonKey);
}
