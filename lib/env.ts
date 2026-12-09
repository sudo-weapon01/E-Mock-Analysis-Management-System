import { z } from "zod";

/**
 * Central environment validation (Section 13: fail fast with a clear setup
 * message instead of a blank page or a cryptic crash).
 *
 * - `NEXT_PUBLIC_*` values are inlined into the bundle at build time; they are
 *   validated on both the server and the browser.
 * - `SUPABASE_SERVICE_ROLE_KEY` is server-only and must never reach the client.
 */

const publicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z
    .string()
    .url("NEXT_PUBLIC_SUPABASE_URL must be a full https:// URL, e.g. https://xxxx.supabase.co"),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z
    .string()
    .min(1, "NEXT_PUBLIC_SUPABASE_ANON_KEY is empty — copy it from Supabase → Settings → API"),
  NEXT_PUBLIC_APP_URL: z
    .string()
    .url("NEXT_PUBLIC_APP_URL must be a full https:// URL, e.g. https://your-app.vercel.app"),
});

const serverEnvSchema = z.object({
  SUPABASE_SERVICE_ROLE_KEY: z
    .string()
    .min(1, "SUPABASE_SERVICE_ROLE_KEY is empty — copy it from Supabase → Settings → API"),
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;

/**
 * Returns human-readable setup problems. Empty array = environment is valid.
 * Safe to call from the browser (server-only keys are checked only on the server).
 */
export function getEnvErrors(): string[] {
  const errors: string[] = [];

  const pub = publicEnvSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  });
  if (!pub.success) {
    for (const issue of pub.error.issues) errors.push(issue.message);
  }

  if (typeof window === "undefined") {
    const srv = serverEnvSchema.safeParse({
      SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    });
    if (!srv.success) {
      for (const issue of srv.error.issues) errors.push(issue.message);
    }
  }

  return errors;
}

/** Throwing accessor for public env vars used by the Supabase clients. */
export function requirePublicEnv(): PublicEnv {
  const parsed = publicEnvSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  });
  if (!parsed.success) {
    const detail = parsed.error.issues.map((i) => i.message).join(" · ");
    throw new Error(
      `Environment not configured: ${detail}. ` +
        `Add the variable in Vercel → Settings → Environment Variables and redeploy ` +
        `(locally: create .env.local from .env.example).`,
    );
  }
  return parsed.data;
}
