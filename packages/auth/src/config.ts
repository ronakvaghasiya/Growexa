export type SupabasePublicConfig = {
  url: string;
  anonKey: string;
};

export type SupabaseServerConfig = SupabasePublicConfig & {
  serviceRoleKey?: string;
};

export function isSupabaseConfigured(config: Partial<SupabasePublicConfig> | null | undefined): boolean {
  return Boolean(config?.url && config?.anonKey);
}

export function requireSupabasePublic(
  config: Partial<SupabasePublicConfig> | null | undefined,
): SupabasePublicConfig {
  if (!isSupabaseConfigured(config)) {
    throw new Error(
      "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY (see docs/SUPABASE.md).",
    );
  }
  return { url: config!.url!, anonKey: config!.anonKey! };
}
