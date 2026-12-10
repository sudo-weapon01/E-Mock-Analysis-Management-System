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
