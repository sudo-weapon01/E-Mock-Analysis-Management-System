import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/lib/supabase/database.types";
import { requirePublicEnv, getEnvErrors } from "@/lib/env";
import { isPreviewMode } from "@/lib/demo/preview";
import { createOfflineClient } from "@/lib/supabase/offline";

/**
 * Supabase client for Server Components, Server Actions and Route Handlers.
 * Session is read from / written to cookies. Use `lib/supabase/admin.ts` when
 * you need the service role key (never expose it to the browser).
 */
export async function createClient() {
  // Preview mode has no database by definition: hand back an inert client so
  // pages render their demo state instead of throwing on missing env vars.
  if (isPreviewMode() && getEnvErrors().length > 0) {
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
