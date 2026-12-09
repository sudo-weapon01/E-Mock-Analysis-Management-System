"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireSchoolAdmin, writeAuditLog } from "@/lib/auth/guards";
import { schoolAssetPath } from "@/lib/storage/assets";
import type { Database } from "@/lib/supabase/database.types";

type SchoolUpdate = Database["public"]["Tables"]["schools"]["Update"];

export interface ManageState {
  error: string | null;
  message?: string;
}

function revalidateSettings() {
  revalidatePath("/settings");
  revalidatePath("/dashboard");
  revalidatePath("/setup");
  revalidatePath("/", "layout");
}

/* -------------------------------------------------------------------------- */
/* School branding assets                                                     */
/* -------------------------------------------------------------------------- */

const ASSET_KINDS = { logo: "logo", signature: "head_teacher_signature", stamp: "school_stamp" } as const;

export async function uploadSchoolAsset(
  kind: "logo" | "signature" | "stamp",
  _prev: ManageState,
  formData: FormData,
): Promise<ManageState> {
  const ctx = await requireSchoolAdmin();
  const school = ctx.school;
  if (!school) return { error: "No school is linked to your account." };

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Choose an image to upload." };
  }
  if (file.size > 5 * 1024 * 1024) {
    return { error: "Images must be smaller than 5 MB." };
  }
  if (!/^image\/(png|jpe?g|webp)$/.test(file.type)) {
    return { error: "Use a PNG, JPG or WebP image." };
  }

  const supabase = await createClient();
  const path = schoolAssetPath(school.id, kind, file);
  const { error: uploadError } = await supabase.storage
    .from("school-assets")
    .upload(path, file, { contentType: file.type, upsert: true });

  if (uploadError) return { error: `Upload failed: ${uploadError.message}` };

  const assetPatch = { [ASSET_KINDS[kind]]: path } as SchoolUpdate;
  const { error } = await supabase.from("schools").update(assetPatch).eq("id", school.id);
  if (error) return { error: error.message };

  await writeAuditLog({
    schoolId: school.id,
    actorId: ctx.userId,
    action: `SCHOOL_${kind.toUpperCase()}_UPLOADED`,
    entity: "schools",
    entityId: school.id,
    after: { path },
  });

  revalidateSettings();
  return { error: null, message: `${kind[0].toUpperCase()}${kind.slice(1)} updated.` };
}

export async function removeSchoolAsset(kind: "logo" | "signature" | "stamp"): Promise<ManageState> {
  const ctx = await requireSchoolAdmin();
  const school = ctx.school;
  if (!school) return { error: "No school is linked to your account." };

  const supabase = await createClient();
  const clearPatch = { [ASSET_KINDS[kind]]: null } as SchoolUpdate;
  const { error } = await supabase.from("schools").update(clearPatch).eq("id", school.id);
  if (error) return { error: error.message };

  revalidateSettings();
  return { error: null, message: "Removed." };
}

/* -------------------------------------------------------------------------- */
/* Academic year & terms                                                      */
/* -------------------------------------------------------------------------- */

const yearSchema = z.object({
  name: z
    .string()
    .trim()
    .regex(/^\d{4}\/\d{4}$/, "Use the format 2026/2027"),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a start date"),
  end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose an end date"),
});

export async function createAcademicYear(_prev: ManageState, formData: FormData): Promise<ManageState> {
  const ctx = await requireSchoolAdmin();
  const school = ctx.school;
  if (!school) return { error: "No school is linked to your account." };

  const parsed = yearSchema.safeParse({
    name: formData.get("name"),
    start_date: formData.get("start_date"),
    end_date: formData.get("end_date"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the values." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("academic_years")
    .insert({ school_id: school.id, ...parsed.data, is_current: false });
  if (error) {
    return { error: error.code === "23505" ? "That academic year already exists." : error.message };
  }

  revalidateSettings();
  return { error: null, message: `${parsed.data.name} created.` };
}

export async function setCurrentAcademicYear(yearId: string): Promise<ManageState> {
  const ctx = await requireSchoolAdmin();
  if (!ctx.school) return { error: "No school is linked to your account." };

  const supabase = await createClient();
  const { error: clearError } = await supabase
    .from("academic_years")
    .update({ is_current: false })
    .eq("school_id", ctx.school.id)
    .eq("is_current", true);
  if (clearError) return { error: clearError.message };

  const { error } = await supabase
    .from("academic_years")
    .update({ is_current: true })
    .eq("id", yearId)
    .eq("school_id", ctx.school.id);
  if (error) return { error: error.message };

  revalidateSettings();
  return { error: null, message: "Current academic year updated." };
}

const termSchema = z.object({
  academic_year_id: z.string().uuid("Choose the academic year"),
  name: z.string().trim().min(1, "Choose the term").max(40),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a start date"),
  end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose an end date"),
  next_term_begins: z.string().optional().or(z.literal("")),
});

export async function createTerm(_prev: ManageState, formData: FormData): Promise<ManageState> {
  const ctx = await requireSchoolAdmin();
  const school = ctx.school;
  if (!school) return { error: "No school is linked to your account." };

  const parsed = termSchema.safeParse({
    academic_year_id: formData.get("academic_year_id"),
    name: formData.get("name"),
    start_date: formData.get("start_date"),
    end_date: formData.get("end_date"),
    next_term_begins: formData.get("next_term_begins") ?? "",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the values." };

  const supabase = await createClient();
  const { error } = await supabase.from("terms").insert({
    school_id: school.id,
    academic_year_id: parsed.data.academic_year_id,
    name: parsed.data.name,
    start_date: parsed.data.start_date,
    end_date: parsed.data.end_date,
    next_term_begins: parsed.data.next_term_begins || null,
    is_current: false,
  });
  if (error) {
    return { error: error.code === "23505" ? "That term already exists for the year." : error.message };
  }

  revalidateSettings();
  return { error: null, message: `${parsed.data.name} created.` };
}

export async function setCurrentTerm(termId: string): Promise<ManageState> {
  const ctx = await requireSchoolAdmin();
  if (!ctx.school) return { error: "No school is linked to your account." };

  const supabase = await createClient();
  await supabase
    .from("terms")
    .update({ is_current: false })
    .eq("school_id", ctx.school.id)
    .eq("is_current", true);

  const { error } = await supabase
    .from("terms")
    .update({ is_current: true })
    .eq("id", termId)
    .eq("school_id", ctx.school.id);
  if (error) return { error: error.message };

  await writeAuditLog({
    schoolId: ctx.school.id,
    actorId: ctx.userId,
    action: "CURRENT_TERM_CHANGED",
    entity: "terms",
    entityId: termId,
  });

  revalidateSettings();
  return { error: null, message: "Current term updated." };
}

/* -------------------------------------------------------------------------- */
/* Classes                                                                    */
/* -------------------------------------------------------------------------- */

const classSchema = z.object({
  id: z.string().uuid().optional().or(z.literal("")),
  name: z.string().trim().min(1, "Class name is required").max(40),
  level: z.coerce.number().int().min(1, "Level must be 1–3").max(3, "Level must be 1–3"),
  class_teacher_id: z.string().uuid().optional().or(z.literal("")),
});

export async function saveClass(_prev: ManageState, formData: FormData): Promise<ManageState> {
  const ctx = await requireSchoolAdmin();
  const school = ctx.school;
  if (!school) return { error: "No school is linked to your account." };

  const parsed = classSchema.safeParse({
    id: formData.get("id") ?? "",
    name: formData.get("name"),
    level: formData.get("level"),
    class_teacher_id: formData.get("class_teacher_id") ?? "",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the values." };

  const supabase = await createClient();
  const payload = {
    name: parsed.data.name,
    level: parsed.data.level,
    class_teacher_id: parsed.data.class_teacher_id || null,
  };

  const { error } = parsed.data.id
    ? await supabase.from("classes").update(payload).eq("id", parsed.data.id).eq("school_id", school.id)
    : await supabase.from("classes").insert({ school_id: school.id, ...payload });

  if (error) {
    return {
      error: error.code === "23505" ? "A class with that name already exists." : error.message,
    };
  }

  revalidateSettings();
  return { error: null, message: parsed.data.id ? "Class updated." : `${payload.name} added.` };
}

export async function deleteClass(classId: string): Promise<ManageState> {
  const ctx = await requireSchoolAdmin();
  if (!ctx.school) return { error: "No school is linked to your account." };

  const supabase = await createClient();
  const { count } = await supabase
    .from("students")
    .select("id", { count: "exact", head: true })
    .eq("class_id", classId);
  if ((count ?? 0) > 0) {
    return { error: `Move the ${count} students in this class to another class first.` };
  }

  const { error } = await supabase
    .from("classes")
    .delete()
    .eq("id", classId)
    .eq("school_id", ctx.school.id);
  if (error) return { error: error.message };

  revalidateSettings();
  return { error: null, message: "Class deleted." };
}

/* -------------------------------------------------------------------------- */
/* Subjects                                                                   */
/* -------------------------------------------------------------------------- */

const subjectSchema = z.object({
  id: z.string().uuid().optional().or(z.literal("")),
  name: z.string().trim().min(1, "Subject name is required").max(80),
  code: z.string().trim().max(12).optional().or(z.literal("")),
  type: z.enum(["CORE", "ELECTIVE"]),
});

export async function saveSubject(_prev: ManageState, formData: FormData): Promise<ManageState> {
  const ctx = await requireSchoolAdmin();
  const school = ctx.school;
  if (!school) return { error: "No school is linked to your account." };

  const parsed = subjectSchema.safeParse({
    id: formData.get("id") ?? "",
    name: formData.get("name"),
    code: formData.get("code") ?? "",
    type: formData.get("type") ?? "CORE",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the values." };

  const supabase = await createClient();
  const payload = {
    name: parsed.data.name,
    code: parsed.data.code || null,
    type: parsed.data.type,
  };

  if (parsed.data.id) {
    const { error } = await supabase
      .from("subjects")
      .update(payload)
      .eq("id", parsed.data.id)
      .eq("school_id", school.id);
    if (error) return { error: error.message };
    revalidateSettings();
    return { error: null, message: "Subject updated." };
  }

  const { error } = await supabase.from("subjects").insert({ school_id: school.id, ...payload });
  if (error) {
    return { error: error.code === "23505" ? "That subject already exists." : error.message };
  }

  revalidateSettings();
  return { error: null, message: `${payload.name} added.` };
}

export async function deleteSubject(subjectId: string): Promise<ManageState> {
  const ctx = await requireSchoolAdmin();
  if (!ctx.school) return { error: "No school is linked to your account." };

  const supabase = await createClient();
  const { count } = await supabase
    .from("scores")
    .select("id", { count: "exact", head: true })
    .eq("subject_id", subjectId);
  if ((count ?? 0) > 0) {
    return { error: "Scores already exist for this subject, so it cannot be deleted." };
  }

  const { error } = await supabase
    .from("subjects")
    .delete()
    .eq("id", subjectId)
    .eq("school_id", ctx.school.id);
  if (error) return { error: error.message };

  revalidateSettings();
  return { error: null, message: "Subject deleted." };
}

/* -------------------------------------------------------------------------- */
/* Teacher accounts                                                           */
/* -------------------------------------------------------------------------- */

const teacherSchema = z.object({
  full_name: z.string().trim().min(2, "Enter the teacher's full name").max(120),
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  role: z.enum(["CLASS_TEACHER", "SUBJECT_TEACHER", "ADMIN"]),
  password: z
    .string()
    .min(8, "Temporary password must be at least 8 characters")
    .max(72)
    .regex(/[A-Za-z]/, "Include at least one letter")
    .regex(/\d/, "Include at least one number"),
});

/**
 * Creates the auth user with the service role (server only) and the matching
 * profile row, then forces a password change on first login.
 */
export async function createTeacherAccount(_prev: ManageState, formData: FormData): Promise<ManageState> {
  const ctx = await requireSchoolAdmin();
  const school = ctx.school;
  if (!school) return { error: "No school is linked to your account." };

  const parsed = teacherSchema.safeParse({
    full_name: formData.get("full_name"),
    email: formData.get("email"),
    role: formData.get("role") ?? "SUBJECT_TEACHER",
    password: formData.get("password"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the values." };

  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.createUser({
    email: parsed.data.email,
    password: parsed.data.password,
    email_confirm: true,
    user_metadata: {
      full_name: parsed.data.full_name,
      role: parsed.data.role,
      school_id: school.id,
      must_change_password: true,
    },
  });

  if (error || !data.user) {
    return {
      error: /already registered|already exists/i.test(error?.message ?? "")
        ? "An account with that email already exists."
        : (error?.message ?? "Could not create the account."),
    };
  }

  // The sign-up trigger creates the profile; make sure the flag is set even if
  // the metadata path was skipped.
  await admin
    .from("profiles")
    .update({ must_change_password: true, is_active: true })
    .eq("id", data.user.id);

  await writeAuditLog({
    schoolId: school.id,
    actorId: ctx.userId,
    action: "TEACHER_ACCOUNT_CREATED",
    entity: "profiles",
    entityId: data.user.id,
    after: { email: parsed.data.email, role: parsed.data.role },
  });

  revalidateSettings();
  return {
    error: null,
    message: `${parsed.data.full_name} added — they must change the temporary password on first login.`,
  };
}

export async function setTeacherRole(profileId: string, role: string): Promise<ManageState> {
  const ctx = await requireSchoolAdmin();
  if (!ctx.school) return { error: "No school is linked to your account." };
  if (profileId === ctx.userId) return { error: "You cannot change your own role." };
  if (!["ADMIN", "CLASS_TEACHER", "SUBJECT_TEACHER"].includes(role)) {
    return { error: "Unknown role." };
  }

  const admin = createAdminClient();
  const { data: target } = await admin
    .from("profiles")
    .select("id, school_id")
    .eq("id", profileId)
    .single();
  if (!target || target.school_id !== ctx.school.id) return { error: "Teacher not found." };

  const { error } = await admin
    .from("profiles")
    .update({ role: role as "ADMIN" | "CLASS_TEACHER" | "SUBJECT_TEACHER" })
    .eq("id", profileId);
  if (error) return { error: error.message };

  revalidateSettings();
  return { error: null, message: "Role updated." };
}

export async function setTeacherActive(profileId: string, isActive: boolean): Promise<ManageState> {
  const ctx = await requireSchoolAdmin();
  if (!ctx.school) return { error: "No school is linked to your account." };
  if (profileId === ctx.userId) return { error: "You cannot deactivate your own account." };

  const admin = createAdminClient();
  const { data: target } = await admin
    .from("profiles")
    .select("id, school_id")
    .eq("id", profileId)
    .single();
  if (!target || target.school_id !== ctx.school.id) return { error: "Teacher not found." };

  const { error } = await admin.from("profiles").update({ is_active: isActive }).eq("id", profileId);
  if (error) return { error: error.message };

  await writeAuditLog({
    schoolId: ctx.school.id,
    actorId: ctx.userId,
    action: isActive ? "TEACHER_ACTIVATED" : "TEACHER_DEACTIVATED",
    entity: "profiles",
    entityId: profileId,
  });

  revalidateSettings();
  return { error: null, message: isActive ? "Account reactivated." : "Account deactivated." };
}

/* -------------------------------------------------------------------------- */
/* Grading scale                                                              */
/* -------------------------------------------------------------------------- */

const gradingSchema = z
  .array(
    z.object({
      id: z.string().uuid(),
      min_score: z.coerce.number().min(0).max(100),
      max_score: z.coerce.number().min(0).max(100),
      remark: z.string().trim().min(1).max(40),
      is_pass: z.boolean(),
    }),
  )
  .min(1);

export async function saveGradingScale(_prev: ManageState, formData: FormData): Promise<ManageState> {
  const ctx = await requireSchoolAdmin();
  const school = ctx.school;
  if (!school) return { error: "No school is linked to your account." };

  const raw = formData.get("bands");
  if (typeof raw !== "string") return { error: "No bands submitted." };

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(raw);
  } catch {
    return { error: "Could not read the grade bands." };
  }

  const parsed = gradingSchema.safeParse(parsedJson);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the grade bands." };

  const supabase = await createClient();
  for (const band of parsed.data) {
    if (band.min_score > band.max_score) {
      return { error: "A band's minimum score cannot be higher than its maximum." };
    }
    const { error } = await supabase
      .from("grading_scales")
      .update({
        min_score: band.min_score,
        max_score: band.max_score,
        remark: band.remark,
        is_pass: band.is_pass,
      })
      .eq("id", band.id)
      .eq("school_id", school.id);
    if (error) return { error: error.message };
  }

  await writeAuditLog({
    schoolId: school.id,
    actorId: ctx.userId,
    action: "GRADING_SCALE_UPDATED",
    entity: "grading_scales",
  });

  revalidatePath("/settings");
  revalidatePath("/analysis");
  return { error: null, message: "Grading scale saved." };
}

/* -------------------------------------------------------------------------- */
/* Remark bank                                                                */
/* -------------------------------------------------------------------------- */

const remarkSchema = z.object({
  id: z.string().uuid().optional().or(z.literal("")),
  scope: z.enum(["CLASS_TEACHER", "HEAD_TEACHER"]),
  min_aggregate: z.coerce.number().int().min(0).max(100),
  max_aggregate: z.coerce.number().int().min(0).max(100),
  remark: z.string().trim().min(5, "Write the remark text").max(400),
});

export async function saveRemarkTemplate(_prev: ManageState, formData: FormData): Promise<ManageState> {
  const ctx = await requireSchoolAdmin();
  const school = ctx.school;
  if (!school) return { error: "No school is linked to your account." };

  const parsed = remarkSchema.safeParse({
    id: formData.get("id") ?? "",
    scope: formData.get("scope") ?? "CLASS_TEACHER",
    min_aggregate: formData.get("min_aggregate"),
    max_aggregate: formData.get("max_aggregate"),
    remark: formData.get("remark"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the values." };
  if (parsed.data.min_aggregate > parsed.data.max_aggregate) {
    return { error: "The minimum aggregate cannot be higher than the maximum." };
  }

  const supabase = await createClient();
  const payload = {
    scope: parsed.data.scope,
    min_aggregate: parsed.data.min_aggregate,
    max_aggregate: parsed.data.max_aggregate,
    remark: parsed.data.remark,
  };

  const { error } = parsed.data.id
    ? await supabase
        .from("remark_templates")
        .update(payload)
        .eq("id", parsed.data.id)
        .eq("school_id", school.id)
    : await supabase.from("remark_templates").insert({ school_id: school.id, ...payload });

  if (error) return { error: error.message };

  revalidateSettings();
  return { error: null, message: parsed.data.id ? "Remark updated." : "Remark added." };
}

export async function deleteRemarkTemplate(id: string): Promise<ManageState> {
  const ctx = await requireSchoolAdmin();
  if (!ctx.school) return { error: "No school is linked to your account." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("remark_templates")
    .delete()
    .eq("id", id)
    .eq("school_id", ctx.school.id);
  if (error) return { error: error.message };

  revalidateSettings();
  return { error: null, message: "Remark deleted." };
}
