"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireSuperAdmin, writeAuditLog } from "@/lib/auth/guards";
import { createAdminClient } from "@/lib/supabase/admin";

export interface AdminActionResult {
  error: string | null;
  message?: string;
}

const createSchoolSchema = z.object({
  name: z.string().trim().min(2, "School name is required").max(160),
  motto: z.string().trim().max(240).optional().or(z.literal("")),
  region: z.string().trim().max(80).optional().or(z.literal("")),
  district: z.string().trim().max(80).optional().or(z.literal("")),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  adminName: z.string().trim().min(2, "Enter the administrator's full name").max(120),
  adminEmail: z.string().trim().toLowerCase().email("Enter a valid administrator email"),
  adminPassword: z
    .string()
    .min(8, "Temporary password must be at least 8 characters")
    .max(72)
    .regex(/[A-Za-z]/, "Include at least one letter")
    .regex(/\d/, "Include at least one number"),
});

/**
 * Creates a school plus its first administrator account (Section: Super Admin).
 * Uses the service role on the server only — the browser never sees the key.
 * New schools start with `setup_step = 0`, so the admin lands on /setup.
 */
export async function createSchoolWithAdmin(input: unknown): Promise<AdminActionResult> {
  const { profile } = await requireSuperAdmin();
  const parsed = createSchoolSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the values." };

  const admin = createAdminClient();

  const { data: school, error: schoolError } = await admin
    .from("schools")
    .insert({
      name: parsed.data.name,
      motto: parsed.data.motto || null,
      region: parsed.data.region || null,
      district: parsed.data.district || null,
      phone: parsed.data.phone || null,
      status: "ACTIVE",
      setup_step: 0,
    })
    .select("id, name")
    .single();

  if (schoolError || !school) {
    return { error: schoolError?.message ?? "Could not create the school." };
  }

  const { data: created, error: userError } = await admin.auth.admin.createUser({
    email: parsed.data.adminEmail,
    password: parsed.data.adminPassword,
    email_confirm: true,
    user_metadata: {
      full_name: parsed.data.adminName,
      role: "ADMIN",
      school_id: school.id,
      must_change_password: true,
    },
  });

  if (userError || !created.user) {
    // Roll the school back so a half-created tenant cannot linger.
    await admin.from("schools").delete().eq("id", school.id);
    return {
      error: /already registered|already exists/i.test(userError?.message ?? "")
        ? "That email already has an account. Use a different administrator email."
        : (userError?.message ?? "Could not create the administrator account."),
    };
  }

  await admin
    .from("profiles")
    .update({ must_change_password: true, is_active: true, role: "ADMIN", school_id: school.id })
    .eq("id", created.user.id);

  await writeAuditLog({
    schoolId: null,
    actorId: profile.id,
    action: "SCHOOL_CREATED",
    entity: "schools",
    entityId: school.id,
    after: { name: school.name, admin: parsed.data.adminEmail },
  });

  revalidatePath("/super-admin");
  revalidatePath("/super-admin/schools");
  return {
    error: null,
    message: `${school.name} created — ${parsed.data.adminName} signs in with the temporary password and must change it.`,
  };
}

const statusSchema = z.object({
  schoolId: z.string().uuid(),
  status: z.enum(["ACTIVE", "SUSPENDED"]),
  reason: z.string().trim().max(300).optional().or(z.literal("")),
});

/** Suspends or reactivates a school. Suspension blocks every user of that school. */
export async function setSchoolStatus(input: unknown): Promise<AdminActionResult> {
  const { profile } = await requireSuperAdmin();
  const parsed = statusSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid request." };

  if (parsed.data.status === "SUSPENDED" && (parsed.data.reason ?? "").trim().length < 5) {
    return { error: "Give a short reason — it is shown to the school's users." };
  }

  const admin = createAdminClient();
  const { data: before } = await admin
    .from("schools")
    .select("id, name, status, suspension_reason")
    .eq("id", parsed.data.schoolId)
    .single();

  if (!before) return { error: "School not found." };

  const { error } = await admin
    .from("schools")
    .update({
      status: parsed.data.status,
      suspension_reason:
        parsed.data.status === "SUSPENDED" ? (parsed.data.reason ?? "").trim() : null,
    })
    .eq("id", parsed.data.schoolId);

  if (error) return { error: error.message };

  await writeAuditLog({
    schoolId: null,
    actorId: profile.id,
    action: parsed.data.status === "SUSPENDED" ? "SCHOOL_SUSPENDED" : "SCHOOL_ACTIVATED",
    entity: "schools",
    entityId: parsed.data.schoolId,
    before,
    after: { status: parsed.data.status, reason: parsed.data.reason ?? null },
  });

  revalidatePath("/super-admin");
  revalidatePath("/super-admin/schools");
  return {
    error: null,
    message:
      parsed.data.status === "SUSPENDED"
        ? `${before.name} suspended — its users are blocked at sign-in.`
        : `${before.name} reactivated.`,
  };
}

const announcementSchema = z.object({
  title: z.string().trim().min(4, "Give the announcement a title").max(140),
  body: z.string().trim().min(10, "Write the message schools will read").max(2000),
  type: z.enum(["INFO", "MAINTENANCE", "NEW_FEATURE"]),
  targetSchoolIds: z.array(z.string().uuid()).max(200).default([]),
  endsAt: z.string().optional().or(z.literal("")),
});

/** Platform announcement — shown as a dismissible banner on school dashboards. */
export async function saveAnnouncement(input: unknown, id?: string): Promise<AdminActionResult> {
  const { profile } = await requireSuperAdmin();
  const parsed = announcementSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the values." };

  const admin = createAdminClient();
  const payload = {
    title: parsed.data.title,
    body: parsed.data.body,
    type: parsed.data.type,
    target_school_ids: parsed.data.targetSchoolIds,
    ends_at: parsed.data.endsAt ? new Date(parsed.data.endsAt).toISOString() : null,
  };

  const { error } = id
    ? await admin.from("announcements").update(payload).eq("id", id)
    : await admin.from("announcements").insert({ ...payload, created_by: profile.id });

  if (error) return { error: error.message };

  await writeAuditLog({
    schoolId: null,
    actorId: profile.id,
    action: id ? "ANNOUNCEMENT_UPDATED" : "ANNOUNCEMENT_CREATED",
    entity: "announcements",
    entityId: id ?? null,
    after: { title: payload.title },
  });

  revalidatePath("/super-admin/announcements");
  revalidatePath("/dashboard");
  return { error: null, message: id ? "Announcement updated." : "Announcement published." };
}

export async function deleteAnnouncement(id: string): Promise<AdminActionResult> {
  const { profile } = await requireSuperAdmin();
  if (!z.string().uuid().safeParse(id).success) return { error: "Invalid announcement." };

  const admin = createAdminClient();
  const { error } = await admin.from("announcements").delete().eq("id", id);
  if (error) return { error: error.message };

  await writeAuditLog({
    schoolId: null,
    actorId: profile.id,
    action: "ANNOUNCEMENT_DELETED",
    entity: "announcements",
    entityId: id,
  });

  revalidatePath("/super-admin/announcements");
  revalidatePath("/dashboard");
  return { error: null, message: "Announcement deleted." };
}
