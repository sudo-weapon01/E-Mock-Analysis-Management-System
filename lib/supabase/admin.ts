import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { createOfflineClient } from "@/lib/supabase/offline";

/**
 * Server-only Supabase client with the service role key.
 * Bypasses RLS — use exclusively in Server Actions / scripts for operations
 * that legitimately cross RLS boundaries (creating auth users, account
 * management, cross-school super admin tooling). NEVER import from client code.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  // Same rule as the server client: an incomplete environment degrades to an
  // inert client rather than throwing out of the caller.
  if (!url || !serviceRoleKey) {
    return createOfflineClient() as unknown as ReturnType<typeof createSupabaseClient<Database>>;
  }

  return createSupabaseClient<Database>(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
