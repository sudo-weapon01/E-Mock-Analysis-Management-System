import "server-only";
import { createClient } from "@/lib/supabase/server";
import { signedAssetUrls } from "@/lib/storage/assets";

export interface StudentTableRow {
  id: string;
  student_id: string;
  full_name: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  gender: "M" | "F";
  date_of_birth: string | null;
  class_id: string | null;
  class_name: string | null;
  guardian_name: string | null;
  guardian_phone: string | null;
  status: "ACTIVE" | "WITHDRAWN" | "GRADUATED";
  passport_photo: string | null;
  photo_url: string | null;
}

export interface StudentFilters {
  search?: string;
  classId?: string;
  status?: string;
  gender?: string;
  page?: number;
  pageSize?: number;
}

export interface StudentsPage {
  rows: StudentTableRow[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
}

const PAGE_SIZE = 25;

export async function loadStudents(
  schoolId: string,
  filters: StudentFilters,
): Promise<StudentsPage> {
  const supabase = await createClient();
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = filters.pageSize ?? PAGE_SIZE;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from("students")
    .select(
      "id, student_id, first_name, middle_name, last_name, gender, date_of_birth, class_id, guardian_name, guardian_phone, status, passport_photo",
      { count: "exact" },
    )
    .eq("school_id", schoolId)
    .order("student_id", { ascending: true })
    .range(from, to);

  if (filters.classId) query = query.eq("class_id", filters.classId);
  if (
    filters.status === "ACTIVE" ||
    filters.status === "WITHDRAWN" ||
    filters.status === "GRADUATED"
  ) {
    query = query.eq("status", filters.status);
  }
  if (filters.gender === "M" || filters.gender === "F") {
    query = query.eq("gender", filters.gender);
  }

  const search = filters.search?.trim();
  if (search) {
    // PostgREST `or` across the name/id columns the office actually searches.
    const escaped = search.replace(/[%,()]/g, " ");
    query = query.or(
      [
        `first_name.ilike.%${escaped}%`,
        `middle_name.ilike.%${escaped}%`,
        `last_name.ilike.%${escaped}%`,
        `student_id.ilike.%${escaped}%`,
      ].join(","),
    );
  }

  const { data, error, count } = await query;
  if (error) throw new Error(`Could not load students: ${error.message}`);

  const classIds = Array.from(
    new Set((data ?? []).map((row) => row.class_id).filter(Boolean)),
  ) as string[];
  const classMap = new Map<string, string>();
  if (classIds.length > 0) {
    const { data: classes } = await supabase.from("classes").select("id, name").in("id", classIds);
    for (const cls of classes ?? []) classMap.set(cls.id, cls.name);
  }

  const photos = await signedAssetUrls(
    "student-photos",
    (data ?? []).map((row) => row.passport_photo),
  );

  const total = count ?? 0;

  return {
    rows: (data ?? []).map((row) => ({
      ...row,
      full_name: [row.first_name, row.middle_name, row.last_name].filter(Boolean).join(" "),
      class_name: row.class_id ? (classMap.get(row.class_id) ?? null) : null,
      photo_url: row.passport_photo ? (photos[row.passport_photo] ?? null) : null,
      status: row.status as StudentTableRow["status"],
      gender: row.gender as StudentTableRow["gender"],
    })),
    total,
    page,
    pageSize,
    pageCount: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export interface ClassOption {
  id: string;
  name: string;
  level: number;
  studentCount: number;
}

export async function loadClassOptions(schoolId: string): Promise<ClassOption[]> {
  const supabase = await createClient();
  const [{ data: classes }, { data: students }] = await Promise.all([
    supabase.from("classes").select("id, name, level").eq("school_id", schoolId).order("name"),
    supabase.from("students").select("class_id").eq("school_id", schoolId),
  ]);

  const counts = new Map<string, number>();
  for (const student of students ?? []) {
    if (!student.class_id) continue;
    counts.set(student.class_id, (counts.get(student.class_id) ?? 0) + 1);
  }

  return (classes ?? []).map((cls) => ({
    id: cls.id,
    name: cls.name,
    level: cls.level,
    studentCount: counts.get(cls.id) ?? 0,
  }));
}

/** Next sequential student id for the current year, e.g. STU-2026-0041. */
export async function nextStudentId(schoolId: string): Promise<string> {
  const supabase = await createClient();
  const year = new Date().getFullYear();
  const { data } = await supabase
    .from("students")
    .select("student_id")
    .eq("school_id", schoolId)
    .like("student_id", `STU-${year}-%`)
    .order("student_id", { ascending: false })
    .limit(1);

  const last = data?.[0]?.student_id;
  const lastNumber = last ? Number(last.split("-").pop()) : 0;
  const next = Number.isFinite(lastNumber) ? lastNumber + 1 : 1;
  return `STU-${year}-${String(next).padStart(4, "0")}`;
}
