import { z } from "zod";

/** Typed server env. Fails fast on invalid values; during `next build`
 *  collection phase (NEXT_PHASE) missing secrets fall back to placeholders
 *  so CI can typecheck/build with dummy env — runtime server code re-validates
 *  via getEnv() on first use (see validateEnvForRuntime). Set
 *  REQUIRE_ENV_AT_BUILD=1 in a deploy gate to make the build itself fail. */
const boolFromString = z.enum(["1", "true", "false", "0"]).optional();

export const serverEnvSchema = z.object({
  DATABASE_URL: z.string().min(1),
  CLERK_SECRET_KEY: z.string().min(1),
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: z.string().min(1).optional(),
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  CLERK_ADMIN_IDS: z.string().optional(),
  CLERK_ADMIN_EMAILS: z.string().optional(),
  // Razorpay (Phase 2) — optional until keys are provisioned, validated when present
  RAZORPAY_KEY_ID: z.string().min(1).optional(),
  NEXT_PUBLIC_RAZORPAY_KEY_ID: z.string().min(1).optional(),
  RAZORPAY_KEY_SECRET: z.string().min(1).optional(),
  RAZORPAY_WEBHOOK_SECRET: z.string().min(1).optional(),
  RAZORPAY_PLAN_PRO_MONTHLY_ID: z.string().min(1).optional(),
  RAZORPAY_PLAN_PRO_YEARLY_ID: z.string().min(1).optional(),
  // Optional integrations
  UPSTASH_REDIS_REST_URL: z.string().url().optional(),
  UPSTASH_REDIS_REST_TOKEN: z.string().min(1).optional(),
  SENTRY_DSN: z.string().url().optional(),
  NEXT_PUBLIC_SENTRY_DSN: z.string().url().optional(),
  RESEND_API_KEY: z.string().min(1).optional(),
  RESEND_FROM_EMAIL: z.string().email().optional(),
  POSTHOG_API_KEY: z.string().min(1).optional(),
  CRON_SECRET: z.string().min(1).optional(),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  REQUIRE_ENV_AT_BUILD: boolFromString,
});
export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cached: ServerEnv | null = null;
export function getEnv(): ServerEnv {
  if (cached) return cached;
  const inBuildPhase = process.env.NEXT_PHASE === "phase-production-build";
  const strict = process.env.REQUIRE_ENV_AT_BUILD === "1";
  const raw: Record<string, string | undefined> = { ...process.env };
  if (inBuildPhase && !strict) {
    raw.DATABASE_URL ??= "postgresql://placeholder:placeholder@localhost:5432/lingo";
    raw.CLERK_SECRET_KEY ??= "placeholder";
  }
  const parsed = serverEnvSchema.safeParse(raw);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new Error(`Invalid environment variables: ${issues}`);
  }
  cached = parsed.data;
  return cached;
}
export function publicEnv() {
  return {
    appUrl: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
    clerkPublishableKey: process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ?? "",
    razorpayKeyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ?? process.env.RAZORPAY_KEY_ID ?? "",
    posthogKey: process.env.NEXT_PUBLIC_POSTHOG_KEY ?? process.env.POSTHOG_API_KEY ?? "",
  };
}
