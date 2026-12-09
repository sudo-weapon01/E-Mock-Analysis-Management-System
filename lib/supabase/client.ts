import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/lib/supabase/database.types";
import { requirePublicEnv } from "@/lib/env";

/**
 * Supabase client for Client Components (browser). Uses cookie sessions via
 * @supabase/ssr. Never pass the service role key here.
 */
export function createClient() {
  const env = requirePublicEnv();
  return createBrowserClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}
