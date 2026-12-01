import { z } from "zod";
import { createEnv, resolveMode } from "./create-env.js";

const clientSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.string().url(),
  NEXT_PUBLIC_APP_NAME: z.string().min(1).default("Growexa Admin"),
  NEXT_PUBLIC_SUPABASE_URL: z.string().url().optional(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1).optional(),
});

const serverSchema = clientSchema.extend({
  GROWEXA_ENV: z.enum(["development", "test", "staging", "production"]).optional(),
  NODE_ENV: z.enum(["development", "test", "production"]).optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional(),
  ADMIN_ALLOWLIST: z.string().optional(),
});

export function adminClientEnv(source?: Record<string, string | undefined>) {
  return createEnv(clientSchema, source ?? process.env);
}

export function adminServerEnv(source?: Record<string, string | undefined>) {
  const env = createEnv(serverSchema, source ?? process.env);
  // SUPABASE_SERVICE_ROLE_KEY is server-schema only — never import this helper into client components.
  return { ...env, mode: resolveMode(source ?? process.env) };
}
