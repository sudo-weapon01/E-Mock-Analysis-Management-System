"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireSession, writeAuditLog } from "@/lib/auth/guards";
import { nextStudentId, loadStudents } from "@/lib/data/students";
import { studentPhotoPath } from "@/lib/storage/assets";
import type { Database } from "@/lib/supabase/database.types";

type StudentUpdate = Database["public"]["Tables"]["students"]["Update"];
type StudentInsert = Database["public"]["Tables"]["students"]["Insert"];

export interface StudentActionState {
  error: string | null;
  success: boolean;
  studentId?: string;
}

const studentSchema = z.object({
  student_id: z
    .string()
    .trim()
    .max(40)
    .optional()
    .or(z.literal("")),
  first_name: z.string().trim().min(1, "First name is required").max(80),
  middle_name: z.string().trim().max(80).optional().or(z.literal("")),
  last_name: z.string().trim().min(1, "Last name is required").max(80),
  gender: z.enum(["M", "F"], { message: "Select the student's gender" }),
  date_of_birth: z
    .string()
    .trim()
    .optional()
    .or(z.literal(""))
    .refine((value) => !value || /^\d{4}-\d{2}-\d{2}$/.test(value), "Enter the date of birth as YYYY-MM-DD"),
  class_id: z.string().uuid().optional().or(z.literal("")),
  guardian_name: z.string().trim().max(120).optional().or(z.literal("")),
  guardian_phone: z.string().trim().max(40).optional().or(z.literal("")),
  status: z.enum(["ACTIVE", "WITHDRAWN", "GRADUATED"]).default("ACTIVE"),
});

export type StudentInput = z.input<typeof studentSchema>;

function toRow(parsed: z.infer<typeof studentSchema>) {
  return {
    first_name: parsed.first_name,
    middle_name: parsed.middle_name || null,
    last_name: parsed.last_name,
    gender: parsed.gender,
    date_of_birth: parsed.date_of_birth || null,
    class_id: parsed.class_id || null,
    guardian_name: parsed.guardian_name || null,
    guardian_phone: parsed.guardian_phone || null,
    status: parsed.status,
  };
}

/** Uploads a passport photo into the school's folder (RLS enforced). */
async function uploadPhoto(
  supabase: Awaited<ReturnType<typeof createClient>>,
  schoolId: string,
  studentId: string,
  file: File,
): Promise<{ path: string | null; error: string | null }> {
  if (file.size === 0) return { path: null, error: null };
  if (file.size > 5 * 1024 * 1024) return { path: null, error: "Photo must be smaller than 5 MB." };
  if (!/^image\/(png|jpe?g|webp)$/.test(file.type)) {
    return { path: null, error: "Use a PNG, JPG or WebP image for the passport photo." };
  }

  const path = studentPhotoPath(schoolId, studentId, file);
  const { error } = await supabase.storage
    .from("student-photos")
    .upload(path, file, { contentType: file.type, upsert: true });

  if (error) return { path: null, error: `Photo upload failed: ${error.message}` };
  return { path, error: null };
}

export async function createStudent(
  _prev: StudentActionState,
  formData: FormData,
): Promise<StudentActionState> {
  const { profile, school } = await requireSession();
  if (!school) return { error: "No school is linked to your account.", success: false };
  if (!["ADMIN", "CLASS_TEACHER"].includes(profile.role)) {
    return { error: "Only the administrator and class teachers can add students.", success: false };
  }

  const parsed = studentSchema.safeParse({
    student_id: formData.get("student_id") ?? "",
    first_name: formData.get("first_name"),
    middle_name: formData.get("middle_name") ?? "",
    last_name: formData.get("last_name"),
    gender: formData.get("gender"),
    date_of_birth: formData.get("date_of_birth") ?? "",
    class_id: formData.get("class_id") ?? "",
    guardian_name: formData.get("guardian_name") ?? "",
    guardian_phone: formData.get("guardian_phone") ?? "",
    status: formData.get("status") ?? "ACTIVE",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the form values.", success: false };
  }

  const supabase = await createClient();
  const studentId = parsed.data.student_id || (await nextStudentId(school.id));

  const { data, error } = await supabase
    .from("students")
    .insert({ school_id: school.id, student_id: studentId, ...toRow(parsed.data) })
    .select("id")
    .single();

  if (error) {
    return {
      error: error.code === "23505" ? "That student ID is already used in this school." : error.message,
      success: false,
    };
  }

  const photo = formData.get("photo");
  if (photo instanceof File && photo.size > 0) {
    const upload = await uploadPhoto(supabase, school.id, data.id, photo);
    if (upload.error) {
      revalidatePath("/students");
      return { error: upload.error, success: false, studentId: data.id };
    }
    if (upload.path) {
      await supabase.from("students").update({ passport_photo: upload.path }).eq("id", data.id);
    }
  }

  await writeAuditLog({
    schoolId: school.id,
    actorId: profile.id,
    action: "STUDENT_CREATED",
    entity: "students",
    entityId: data.id,
    after: { student_id: studentId, name: `${parsed.data.first_name} ${parsed.data.last_name}` },
  });

  revalidatePath("/students");
  revalidatePath("/dashboard");
  return { error: null, success: true, studentId: data.id };
}

export async function updateStudent(
  _prev: StudentActionState,
  formData: FormData,
): Promise<StudentActionState> {
  const { profile, school } = await requireSession();
  if (!school) return { error: "No school is linked to your account.", success: false };
  if (!["ADMIN", "CLASS_TEACHER"].includes(profile.role)) {
    return { error: "Only the administrator and class teachers can edit students.", success: false };
  }

  const id = String(formData.get("id") ?? "");
  if (!z.string().uuid().safeParse(id).success) {
    return { error: "Invalid student.", success: false };
  }

  const parsed = studentSchema.safeParse({
    student_id: formData.get("student_id") ?? "",
    first_name: formData.get("first_name"),
    middle_name: formData.get("middle_name") ?? "",
    last_name: formData.get("last_name"),
    gender: formData.get("gender"),
    date_of_birth: formData.get("date_of_birth") ?? "",
    class_id: formData.get("class_id") ?? "",
    guardian_name: formData.get("guardian_name") ?? "",
    guardian_phone: formData.get("guardian_phone") ?? "",
    status: formData.get("status") ?? "ACTIVE",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the form values.", success: false };
  }

  const supabase = await createClient();
  const { data: before } = await supabase
    .from("students")
    .select("*")
    .eq("id", id)
    .eq("school_id", school.id)
    .single();

  const patch: StudentUpdate = toRow(parsed.data);
  if (parsed.data.student_id) patch.student_id = parsed.data.student_id;

  const photo = formData.get("photo");
  if (photo instanceof File && photo.size > 0) {
    const upload = await uploadPhoto(supabase, school.id, id, photo);
    if (upload.error) return { error: upload.error, success: false };
    if (upload.path) patch.passport_photo = upload.path;
  }

  const { error } = await supabase
    .from("students")
    .update(patch)
    .eq("id", id)
    .eq("school_id", school.id);
  if (error) {
    return {
      error: error.code === "23505" ? "That student ID is already used in this school." : error.message,
      success: false,
    };
  }

  await writeAuditLog({
    schoolId: school.id,
    actorId: profile.id,
    action: "STUDENT_UPDATED",
    entity: "students",
    entityId: id,
    before,
    after: patch,
  });

  revalidatePath("/students");
  revalidatePath("/dashboard");
  return { error: null, success: true, studentId: id };
}

export async function deleteStudent(id: string): Promise<{ error: string | null }> {
  const { profile, school } = await requireSession();
  if (!school) return { error: "No school is linked to your account." };
  if (profile.role !== "ADMIN") return { error: "Only the school administrator can delete students." };

  const supabase = await createClient();
  const { data: before } = await supabase
    .from("students")
    .select("student_id, first_name, last_name, passport_photo")
    .eq("id", id)
    .eq("school_id", school.id)
    .single();

  const { error } = await supabase.from("students").delete().eq("id", id).eq("school_id", school.id);
  if (error) return { error: error.message };

  if (before?.passport_photo) {
    await supabase.storage.from("student-photos").remove([before.passport_photo]);
  }

  await writeAuditLog({
    schoolId: school.id,
    actorId: profile.id,
    action: "STUDENT_DELETED",
    entity: "students",
    entityId: id,
    before,
  });

  revalidatePath("/students");
  revalidatePath("/dashboard");
  return { error: null };
}

const importRowSchema = z.object({
  student_id: z.string().trim().max(40).optional().or(z.literal("")),
  first_name: z.string().trim().min(1),
  middle_name: z.string().trim().max(80).optional().or(z.literal("")),
  last_name: z.string().trim().min(1),
  gender: z.string().trim(),
  date_of_birth: z.string().trim().optional().or(z.literal("")),
  class_name: z.string().trim().optional().or(z.literal("")),
  guardian_name: z.string().trim().max(120).optional().or(z.literal("")),
  guardian_phone: z.string().trim().max(40).optional().or(z.literal("")),
});

export interface ImportResult {
  error: string | null;
  inserted: number;
  skipped: number;
  messages: string[];
}

/** Bulk import from the parsed Excel/CSV rows (parsed in the browser). */
export async function importStudents(rows: unknown[]): Promise<ImportResult> {
  const { profile, school } = await requireSession();
  if (!school) return { error: "No school is linked to your account.", inserted: 0, skipped: 0, messages: [] };
  if (!["ADMIN", "CLASS_TEACHER"].includes(profile.role)) {
    return {
      error: "Only the administrator and class teachers can import students.",
      inserted: 0,
      skipped: 0,
      messages: [],
    };
  }
  if (!Array.isArray(rows) || rows.length === 0) {
    return { error: "The file has no rows.", inserted: 0, skipped: 0, messages: [] };
  }
  if (rows.length > 1000) {
    return { error: "Import at most 1000 students per file.", inserted: 0, skipped: 0, messages: [] };
  }

  const supabase = await createClient();
  const { data: classes } = await supabase.from("classes").select("id, name").eq("school_id", school.id);
  const classByName = new Map((classes ?? []).map((cls) => [cls.name.toLowerCase().trim(), cls.id]));

  const existing = await supabase
    .from("students")
    .select("student_id")
    .eq("school_id", school.id)
    .not("student_id", "is", null);
  const existingIds = new Set((existing.data ?? []).map((row) => row.student_id));

  const messages: string[] = [];
  const payload: StudentInsert[] = [];
  let skipped = 0;
  let sequence = existingIds.size;

  rows.forEach((raw, index) => {
    const parsed = importRowSchema.safeParse(raw);
    if (!parsed.success) {
      skipped++;
      messages.push(`Row ${index + 2}: missing first or last name.`);
      return;
    }

    const genderRaw = parsed.data.gender.trim().toUpperCase();
    const gender =
      genderRaw.startsWith("F") || genderRaw === "GIRL" || genderRaw === "FEMALE"
        ? "F"
        : genderRaw.startsWith("M") || genderRaw === "BOY" || genderRaw === "MALE"
          ? "M"
          : null;
    if (!gender) {
      skipped++;
      messages.push(`Row ${index + 2}: gender must be M or F.`);
      return;
    }

    const classId = parsed.data.class_name ? (classByName.get(parsed.data.class_name.toLowerCase()) ?? null) : null;

    let studentId = parsed.data.student_id;
    if (!studentId || existingIds.has(studentId)) {
      do {
        sequence++;
        studentId = `STU-${new Date().getFullYear()}-${String(sequence).padStart(4, "0")}`;
      } while (existingIds.has(studentId));
      if (parsed.data.student_id && parsed.data.student_id !== studentId) {
        messages.push(`Row ${index + 2}: student ID already used — assigned ${studentId}.`);
      }
    }
    existingIds.add(studentId);

    payload.push({
      school_id: school.id,
      student_id: studentId,
      first_name: parsed.data.first_name,
      middle_name: parsed.data.middle_name || null,
      last_name: parsed.data.last_name,
      gender,
      date_of_birth: /^\d{4}-\d{2}-\d{2}$/.test(parsed.data.date_of_birth ?? "")
        ? parsed.data.date_of_birth
        : null,
      class_id: classId,
      guardian_name: parsed.data.guardian_name || null,
      guardian_phone: parsed.data.guardian_phone || null,
      status: "ACTIVE" as const,
    });
  });

  if (payload.length === 0) {
    return { error: "No valid rows found in the file.", inserted: 0, skipped, messages };
  }

  let inserted = 0;
  for (let i = 0; i < payload.length; i += 200) {
    const chunk = payload.slice(i, i + 200);
    const { error, count } = await supabase.from("students").insert(chunk, { count: "exact" });
    if (error) {
      return {
        error: `Import stopped after ${inserted} students: ${error.message}`,
        inserted,
        skipped,
        messages,
      };
    }
    inserted += count ?? chunk.length;
  }

  await writeAuditLog({
    schoolId: school.id,
    actorId: profile.id,
    action: "STUDENTS_IMPORTED",
    entity: "students",
    after: { inserted, skipped },
  });

  revalidatePath("/students");
  revalidatePath("/dashboard");
  return { error: null, inserted, skipped, messages };
}

/** Full export (no pagination) for the Excel button. */
export async function exportStudents(filters: {
  search?: string;
  classId?: string;
  status?: string;
  gender?: string;
}): Promise<{ error: string | null; rows: Array<Record<string, string>> }> {
  const { school } = await requireSession();
  if (!school) return { error: "No school is linked to your account.", rows: [] };

  const data = await loadStudents(school.id, { ...filters, page: 1, pageSize: 1000 });
  return {
    error: null,
    rows: data.rows.map((row) => ({
      "Student ID": row.student_id,
      "First name": row.first_name,
      "Middle name": row.middle_name ?? "",
      "Last name": row.last_name,
      Gender: row.gender,
      "Date of birth": row.date_of_birth ?? "",
      Class: row.class_name ?? "",
      "Guardian name": row.guardian_name ?? "",
      "Guardian phone": row.guardian_phone ?? "",
      Status: row.status,
    })),
  };
}
