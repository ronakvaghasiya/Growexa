import { z, type ZodTypeAny } from "zod";

export type EnvMode = "development" | "test" | "staging" | "production";

const modeSchema = z.enum(["development", "test", "staging", "production"]);

export function createEnv<T extends ZodTypeAny>(
  schema: T,
  source: Record<string, string | undefined> = process.env,
): z.infer<T> {
  const parsed = schema.safeParse(source);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${details}`);
  }
  return parsed.data;
}

export function resolveMode(source: Record<string, string | undefined> = process.env): EnvMode {
  const raw = source.GROWEXA_ENV ?? source.NODE_ENV ?? "development";
  const normalized =
    raw === "production" || raw === "staging" || raw === "test" || raw === "development"
      ? raw
      : "development";
  return modeSchema.parse(normalized);
}
