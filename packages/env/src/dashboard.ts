import { z } from "zod";
import { createEnv, resolveMode } from "./create-env";

const clientSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.string().url(),
  NEXT_PUBLIC_APP_NAME: z.string().min(1).default("Growexa Dashboard"),
  NEXT_PUBLIC_SUPABASE_URL: z.string().url().optional(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1).optional(),
});

const serverSchema = clientSchema.extend({
  GROWEXA_ENV: z.enum(["development", "test", "staging", "production"]).optional(),
  NODE_ENV: z.enum(["development", "test", "production"]).optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional(),
  /** Optional — AI qualification stays gated when unset */
  OPENAI_API_KEY: z.string().min(1).optional(),
  GROWEXA_AI_MODEL: z.string().min(1).optional(),
  /** Optional — follow-up email stays gated when unset */
  RESEND_API_KEY: z.string().min(1).optional(),
  GROWEXA_EMAIL_FROM: z.string().min(1).optional(),
  /** Optional — n8n outbound stays gated when unset */
  N8N_LEAD_WEBHOOK_URL: z.string().url().optional(),
  N8N_LEAD_WEBHOOK_SECRET: z.string().min(1).optional(),
  /** Optional ops fallback for HMAC ingest verification */
  LEAD_INGEST_SECRET: z.string().min(1).optional(),
  /** Optional Meta / Instagram — fail closed when unset (SCRUM-14) */
  META_APP_ID: z.string().min(1).optional(),
  META_APP_SECRET: z.string().min(1).optional(),
  META_WEBHOOK_VERIFY_TOKEN: z.string().min(1).optional(),
  IG_TOKEN_ENCRYPTION_KEY: z
    .string()
    .regex(/^[0-9a-fA-F]{64}$/)
    .optional(),
  META_GRAPH_API_VERSION: z.string().min(1).optional(),
  /** Human-set only after Meta App Review evidence — never invent */
  META_APP_REVIEW_STATUS: z.enum(["pending", "approved"]).optional(),
  /** Optional Razorpay — live charges fail closed until keys + approvals (SCRUM-16) */
  RAZORPAY_KEY_ID: z.string().min(1).optional(),
  RAZORPAY_KEY_SECRET: z.string().min(1).optional(),
  RAZORPAY_WEBHOOK_SECRET: z.string().min(1).optional(),
  RAZORPAY_MODE: z.enum(["sandbox", "live"]).optional(),
  /** Human-set after founder + CA price lock — never invent */
  GROWEXA_PRICES_APPROVED: z.enum(["true", "false", "1", "0"]).optional(),
  GROWEXA_PAYMENTS_LIVE: z.enum(["true", "false", "1", "0"]).optional(),
  BILLING_LIVE: z.enum(["true", "false", "1", "0"]).optional(),
  /** Optional GA4 — insights fail closed until property + credentials + live flag (SCRUM-21) */
  GA4_PROPERTY_ID: z.string().min(1).optional(),
  GA4_SERVICE_ACCOUNT_JSON: z.string().min(1).optional(),
  GOOGLE_APPLICATION_CREDENTIALS: z.string().min(1).optional(),
  GROWEXA_GA4_LIVE: z.enum(["true", "false", "1", "0"]).optional(),
  GROWEXA_META_INSIGHTS_LIVE: z.enum(["true", "false", "1", "0"]).optional(),
  GROWEXA_ANALYTICS_EMAIL_LIVE: z.enum(["true", "false", "1", "0"]).optional(),
});

export function dashboardClientEnv(source?: Record<string, string | undefined>) {
  return createEnv(clientSchema, source ?? process.env);
}

export function dashboardServerEnv(source?: Record<string, string | undefined>) {
  const env = createEnv(serverSchema, source ?? process.env);
  // SUPABASE_SERVICE_ROLE_KEY is server-schema only — never import this helper into client components.
  return { ...env, mode: resolveMode(source ?? process.env) };
}
