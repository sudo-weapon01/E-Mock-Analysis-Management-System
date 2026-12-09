import "server-only";
import { cookies } from "next/headers";
import { createHash } from "node:crypto";
import { createClient } from "@/lib/supabase/server";

/**
 * Extra server-side gate for school data actions.
 *
 * Supabase signs the session into an httpOnly cookie; on top of that we set a
 * short-lived, HMAC-style digest cookie (bound to the Supabase access token)
 * when the dashboard layout renders. Server actions that write scores re-check
 * it, so a replayed action from a stale tab is rejected.
 */
const COOKIE = "em_gate";

function digest(token: string) {
  return createHash("sha256")
    .update(`${token}:${process.env.SUPABASE_SERVICE_ROLE_KEY?.slice(0, 12) ?? "dev"}`)
    .digest("hex")
    .slice(0, 32);
}

export async function issueGateCookie() {
  const supabase = await createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session?.access_token) return;

  const store = await cookies();
  store.set(COOKIE, digest(session.access_token), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 8,
  });
}

export async function verifyGateCookie(): Promise<boolean> {
  const supabase = await createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session?.access_token) return false;

  const store = await cookies();
  const cookie = store.get(COOKIE)?.value;
  if (!cookie) return false;
  return cookie === digest(session.access_token);
}
