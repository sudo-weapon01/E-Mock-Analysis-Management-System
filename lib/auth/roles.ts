import type { ProfileRole } from "@/lib/supabase/database.types";

export type { ProfileRole };

export const ROLE_LABELS: Record<ProfileRole, string> = {
  SUPER_ADMIN: "Super Admin",
  ADMIN: "Admin / Head Teacher",
  CLASS_TEACHER: "Class Teacher",
  SUBJECT_TEACHER: "Subject Teacher",
};

/** Roles that manage a school's accounts, settings and approvals. */
export const SCHOOL_ADMIN_ROLES: readonly ProfileRole[] = ["ADMIN"] as const;

export function isSchoolAdmin(role: ProfileRole): boolean {
  return SCHOOL_ADMIN_ROLES.includes(role);
}

/** Where each role lands after login. */
export function homePathForRole(role: ProfileRole): string {
  return role === "SUPER_ADMIN" ? "/super-admin" : "/dashboard";
}

export function isSuperAdminPath(pathname: string): boolean {
  return pathname === "/super-admin" || pathname.startsWith("/super-admin/");
}

/** Route prefixes only Super Admins may visit. */
export const SUPER_ADMIN_PREFIX = "/super-admin" as const;

/**
 * Every route inside the signed-in application. Anything else that is not in
 * `PUBLIC_PATH_PREFIXES` is an unknown address: middleware lets it through so
 * Next renders the 404 page instead of bouncing the visitor to /login (which
 * made every typo look like a broken sign-in).
 */
export const APP_PATH_PREFIXES = [
  "/dashboard",
  "/students",
  "/results",
  "/analysis",
  "/analytics",
  "/performance",
  "/rankings",
  "/broadsheet",
  "/report-cards",
  "/approvals",
  "/settings",
  "/help",
  "/about",
  "/setup",
  "/change-password",
  "/mfa",
  SUPER_ADMIN_PREFIX,
] as const;

/** True for routes that exist and require a session. */
export function isAppPath(pathname: string): boolean {
  return APP_PATH_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/** Routes reachable without a session. */
export const PUBLIC_PATH_PREFIXES = [
  "/setup-error",
  "/login",
  "/forgot-password",
  "/reset-password",
  "/auth",
  "/verify",
  "/showcase",
  "/privacy",
  "/terms",
  "/suspended",
  "/offline",
] as const;
