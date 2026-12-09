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
  // Optional. Only used to build absolute links (report verification URLs, the
  // metadata base). A deployment without it still authenticates perfectly well,
  // so it must never be treated as a reason to disable the database.
  //
  // An empty string counts as absent: that is how hosts hand over a variable
  // that was added but left blank.
  NEXT_PUBLIC_APP_URL: z.preprocess(
    (value) => (value === "" || value === undefined ? undefined : value),
    z
      .string()
      .url("NEXT_PUBLIC_APP_URL must be a full https:// URL, e.g. https://your-app.vercel.app")
      .optional(),
  ),
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;

/**
 * The two values without which Supabase cannot be contacted at all. Everything
 * else is optional, and must never make the app behave as if there were no
 * database.
 */
function hasDatabaseCredentials(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return false;
  try {
    new URL(url);
  } catch {
    return false;
  }
  return key.length > 20;
}

/**
 * Returns human-readable setup problems. Empty array = environment is valid.
 * Safe to call from the browser (server-only keys are checked only on the server).
 */
export function getEnvErrors(): string[] {
  // Without Supabase credentials there is nothing to configure, so there is
  // nothing to complain about: demo mode handles authentication instead.
  if (!hasDatabaseCredentials()) return [];

  const errors: string[] = [];

  const pub = publicEnvSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  });
  if (!pub.success) {
    for (const issue of pub.error.issues) errors.push(issue.message);
  }

  // The service role key is only needed for privileged operations, not for
  // signing in, so its absence is not reported here and never blocks the client.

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
