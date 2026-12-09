import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Profile, ProfileRole, School } from "@/lib/supabase/database.types";
import { demoProfile, demoSchool } from "@/lib/demo/preview";
import { getPreviewAccount } from "@/lib/demo/session";

export interface SessionContext {
  userId: string;
  profile: Profile;
  school: School | null;
}

/**
 * Server-side guard: resolves the signed-in user, their profile and school,
 * and redirects to the right place when the session is missing, the account is
 * deactivated, or the school is suspended.
 */
export async function requireSession(): Promise<SessionContext> {
  // Preview mode: a signed demo cookie replaces the Supabase session so every
  // screen is explorable without a reachable database. See lib/demo/preview.ts.
  const preview = await getPreviewAccount();
  if (preview) {
    return {
      userId: demoProfile(preview).id,
      profile: demoProfile(preview),
      school: preview.role === "SUPER_ADMIN" ? null : demoSchool(),
    };
  }

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single();

  if (!profile || !profile.is_active) redirect("/suspended");

  let school: School | null = null;
  if (profile.school_id) {
    const { data } = await supabase
      .from("schools")
      .select("*")
      .eq("id", profile.school_id)
      .single();
    school = data;
    if (school && school.status === "SUSPENDED") redirect("/suspended");
  }

  if (profile.must_change_password) redirect("/change-password");

  return { userId: user.id, profile, school };
}

/** Guard for pages/actions restricted to one or more roles. */
export async function requireRole(...roles: ProfileRole[]): Promise<SessionContext> {
  const ctx = await requireSession();
  if (!roles.includes(ctx.profile.role)) {
    redirect(ctx.profile.role === "SUPER_ADMIN" ? "/super-admin" : "/dashboard");
  }
  return ctx;
}

/** Guard for pages/actions restricted to school admins of the current school. */
export async function requireSchoolAdmin(): Promise<SessionContext> {
  return requireRole("ADMIN");
}

/** Guard for the Super Admin area (read-only support mode is layered on top). */
export async function requireSuperAdmin(): Promise<SessionContext> {
  return requireRole("SUPER_ADMIN");
}

/**
 * Audit log helper — every score change, approval and super admin action must
 * be recorded (Section 9).
 */
export async function writeAuditLog(entry: {
  schoolId: string | null;
  actorId: string;
  action: string;
  entity: string;
  entityId?: string | null;
  before?: unknown;
  after?: unknown;
}): Promise<void> {
  const admin = createAdminClient();
  await admin.from("audit_logs").insert({
    school_id: entry.schoolId,
    actor_id: entry.actorId,
    action: entry.action,
    entity: entry.entity,
    entity_id: entry.entityId ?? null,
    before: (entry.before ?? null) as never,
    after: (entry.after ?? null) as never,
  });
}
