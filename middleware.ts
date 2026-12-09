import { type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { resolveRouteAccess } from "@/lib/auth/route-access";

/**
 * Edge middleware: refreshes the Supabase cookie session, then enforces
 * role / school / forced-password-change routing (Section 3, 8A).
 * Never trust the UI alone — this runs before every protected route.
 */
export async function middleware(request: NextRequest) {
  const { supabaseResponse, supabase, user } = await updateSession(request);
  const { pathname } = request.nextUrl;

  // Environment not configured: let the app render the setup guide.
  if (!supabase) return supabaseResponse;

  if (!user) {
    const access = resolveRouteAccess({
      pathname,
      role: null,
      isActive: false,
      schoolSuspended: false,
      mustChangePassword: false,
    });
    if (access.action === "redirect") {
      const url = request.nextUrl.clone();
      url.pathname = access.to;
      url.search = "";
      return Response.redirect(url);
    }
    return supabaseResponse;
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, is_active, must_change_password, school_id")
    .eq("id", user.id)
    .single();

  let schoolSuspended = false;
  if (profile?.school_id) {
    const { data: school } = await supabase
      .from("schools")
      .select("status")
      .eq("id", profile.school_id)
      .single();
    schoolSuspended = school?.status === "SUSPENDED";
  }

  const access = resolveRouteAccess({
    pathname,
    role: profile?.role ?? null,
    isActive: profile?.is_active ?? false,
    schoolSuspended,
    mustChangePassword: profile?.must_change_password ?? false,
  });

  if (access.action === "redirect") {
    const url = request.nextUrl.clone();
    url.pathname = access.to;
    url.search = "";
    return Response.redirect(url);
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    // Run on everything except static assets.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map|woff2?)$).*)",
  ],
};
