import { z } from "zod";
import { createEnv, resolveMode } from "./create-env";

const clientSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.string().url(),
  NEXT_PUBLIC_APP_NAME: z.string().min(1).default("Growexa"),
  NEXT_PUBLIC_DASHBOARD_URL: z.string().url().optional(),
  /** Optional Plausible domain — analytics stay off when unset. */
  NEXT_PUBLIC_PLAUSIBLE_DOMAIN: z.string().min(1).optional(),
  NEXT_PUBLIC_PLAUSIBLE_SCRIPT_SRC: z.string().url().optional(),
});

const serverSchema = clientSchema.extend({
  GROWEXA_ENV: z.enum(["development", "test", "staging", "production"]).optional(),
  NODE_ENV: z.enum(["development", "test", "production"]).optional(),
  CONTACT_WEBHOOK_URL: z.string().url().optional(),
  CONTACT_STORAGE_PATH: z.string().min(1).optional(),
  /** Optional — when set, public blog can list published CMS documents. */
  NEXT_PUBLIC_SUPABASE_URL: z.string().url().optional(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(20).optional(),
});

export function websiteClientEnv(source?: Record<string, string | undefined>) {
  return createEnv(clientSchema, source ?? process.env);
}

export function websiteServerEnv(source?: Record<string, string | undefined>) {
  const env = createEnv(serverSchema, source ?? process.env);
  return { ...env, mode: resolveMode(source ?? process.env) };
}
