import { z } from "zod";
import { createEnv, resolveMode } from "./create-env.js";

const clientSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.string().url(),
  NEXT_PUBLIC_APP_NAME: z.string().min(1).default("Growexa"),
});

const serverSchema = clientSchema.extend({
  GROWEXA_ENV: z.enum(["development", "test", "staging", "production"]).optional(),
  NODE_ENV: z.enum(["development", "test", "production"]).optional(),
});

export function websiteClientEnv(source?: Record<string, string | undefined>) {
  return createEnv(clientSchema, source ?? process.env);
}

export function websiteServerEnv(source?: Record<string, string | undefined>) {
  const env = createEnv(serverSchema, source ?? process.env);
  return { ...env, mode: resolveMode(source ?? process.env) };
}
