import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/lib/supabase/database.types";
import { requirePublicEnv, getEnvErrors } from "@/lib/env";
import { createOfflineClient } from "@/lib/supabase/offline";

/**
 * Supabase client for Server Components, Server Actions and Route Handlers.
 * Session is read from / written to cookies. Use `lib/supabase/admin.ts` when
 * you need the service role key (never expose it to the browser).
 */
export async function createClient() {
  // A misconfigured environment must never throw its way out of a page or a
  // server action: that is how a missing variable turns into a 500 on the login
  // screen. Hand back an inert client instead, so callers can degrade. The
  // public pages stay usable, and the authenticated layouts show the setup
  // guide rather than a stack trace.
  if (getEnvErrors().length > 0) {
    return createOfflineClient() as unknown as ReturnType<typeof createServerClient<Database>>;
  }

  const cookieStore = await cookies();
  const env = requirePublicEnv();

  return createServerClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // The setAll method was called from a Server Component — safe to
            // ignore when middleware refreshes the session.
          }
        },
      },
    },
  );
}
