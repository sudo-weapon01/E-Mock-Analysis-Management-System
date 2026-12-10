import type { ProfileRole } from "@/lib/supabase/database.types";
import {
  PUBLIC_PATH_PREFIXES,
  isSuperAdminPath,
  isAppPath,
  homePathForRole,
} from "@/lib/auth/roles";

/**
 * Pure route-access decision used by middleware (and unit-tested in
 * tests/unit/route-access.test.ts).
 */
export interface RouteAccessInput {
  pathname: string;
  /** null when there is no session */
  role: ProfileRole | null;
  isActive: boolean;
  schoolSuspended: boolean;
  mustChangePassword: boolean;
}

export type RouteAccess = { action: "allow" } | { action: "redirect"; to: string };

function isPublicPath(pathname: string): boolean {
  if (pathname === "/") return true;
  return PUBLIC_PATH_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

export function resolveRouteAccess(input: RouteAccessInput): RouteAccess {
  const { pathname, role, isActive, schoolSuspended, mustChangePassword } = input;

  // Static assets and API routes are always allowed (Next internals, PWA, etc.)
  if (pathname.startsWith("/_next") || pathname.startsWith("/api") || pathname.includes(".")) {
    return { action: "allow" };
  }

  if (isPublicPath(pathname)) {
    // Logged-in users don't need the login screen again.
    if (role && pathname === "/login") {
      if (!isActive || schoolSuspended) return { action: "allow" };
      if (mustChangePassword) return { action: "redirect", to: "/change-password" };
      return { action: "redirect", to: homePathForRole(role) };
    }
    return { action: "allow" };
  }

  // Unknown addresses are not ours to redirect: let them 404.
  if (!isAppPath(pathname)) {
    return { action: "allow" };
  }

  // Everything else needs a session.
  if (!role) {
    return { action: "redirect", to: "/login" };
  }

  // Suspended school / deactivated account → friendly support page.
  if (schoolSuspended || !isActive) {
    return { action: "redirect", to: "/suspended" };
  }

  // Forced password change on first login.
  if (mustChangePassword && pathname !== "/change-password") {
    return { action: "redirect", to: "/change-password" };
  }
  if (mustChangePassword && pathname === "/change-password") {
    return { action: "allow" };
  }

  // Super Admin area is exclusive; school users stay out and vice versa.
  if (isSuperAdminPath(pathname)) {
    return role === "SUPER_ADMIN"
      ? { action: "allow" }
      : { action: "redirect", to: homePathForRole(role) };
  }
  if (role === "SUPER_ADMIN") {
    return { action: "redirect", to: "/super-admin" };
  }

  return { action: "allow" };
}
