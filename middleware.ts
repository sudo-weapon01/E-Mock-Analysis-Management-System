import { type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { resolveRouteAccess } from "@/lib/auth/route-access";
import { findDemoAccount } from "@/lib/demo/preview";

/**
 * Edge middleware: refreshes the Supabase cookie session, then enforces
 * role / school / forced-password-change routing (Section 3, 8A).
 * Never trust the UI alone — this runs before every protected route.
 */
export async function middleware(request: NextRequest) {
  const { supabaseResponse, supabase, user } = await updateSession(request);
  const { pathname } = request.nextUrl;

  // ---- Preview / demo session ---------------------------------------------
  // When there is no usable Supabase session, a signed demo cookie stands in
  // for it. We only need to confirm the cookie names a known demo account; the
  // real signature check happens in the Node runtime (lib/demo/session.ts).
  if (!user) {
    const cookie = request.cookies.get("emock_preview")?.value;
    const body = cookie?.split(".")[0];
    let email: string | null = null;
    if (body) {
      try {
        const decoded = JSON.parse(atob(body.replace(/-/g, "+").replace(/_/g, "/"))) as {
          email?: string;
        };
        email = decoded.email ?? null;
      } catch {
        email = null;
      }
    }

    const account = email ? findDemoAccount(email) : null;

    if (account) {
      const access = resolveRouteAccess({
        pathname,
        role: account.role,
        isActive: true,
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

    // Not signed in: the login screen is public, everything else goes there.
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

  // Environment not configured: send every page to the setup guide instead of
  // rendering a crash. Health checks and assets stay reachable.
  if (!supabase) {
    if (
      pathname === "/setup-error" ||
      pathname.startsWith("/api/") ||
      pathname.startsWith("/_next")
    ) {
      return supabaseResponse;
    }
    const url = request.nextUrl.clone();
    url.pathname = "/setup-error";
    url.search = "";
    return Response.redirect(url);
  }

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
