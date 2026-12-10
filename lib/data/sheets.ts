import "server-only";
import { createClient } from "@/lib/supabase/server";

export type SheetStatus = "DRAFT" | "SUBMITTED" | "APPROVED" | "RETURNED";

export interface SheetState {
  id: string;
  status: SheetStatus;
  returnComment: string | null;
  submittedAt: string | null;
  reviewedAt: string | null;
}

export interface ApprovalRow {
  id: string;
  status: SheetStatus;
  assessmentId: string;
  assessmentName: string;
  deadline: string | null;
  classId: string;
  className: string;
  subjectId: string;
  subjectName: string;
  submittedAt: string | null;
  reviewedAt: string | null;
  returnComment: string | null;
  entered: number;
  students: number;
}

/** The approval state of one class-subject sheet (may not exist yet). */
export async function loadSheetState(input: {
  schoolId: string;
  assessmentId: string;
  classId: string;
  subjectId: string;
}): Promise<SheetState | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("score_sheets")
    .select("id, status, return_comment, submitted_at, reviewed_at")
    .eq("school_id", input.schoolId)
    .eq("assessment_id", input.assessmentId)
    .eq("class_id", input.classId)
    .eq("subject_id", input.subjectId)
    .maybeSingle();

  if (!data) return null;
  return {
    id: data.id,
    status: data.status as SheetStatus,
    returnComment: data.return_comment,
    submittedAt: data.submitted_at,
    reviewedAt: data.reviewed_at,
  };
}

/** Every sheet for the current assessment so the results page can show counts. */
export async function loadAssessmentSheetSummary(schoolId: string, assessmentId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("score_sheets")
    .select("status")
    .eq("school_id", schoolId)
    .eq("assessment_id", assessmentId);

  const summary = { DRAFT: 0, SUBMITTED: 0, APPROVED: 0, RETURNED: 0, total: 0 };
  for (const sheet of data ?? []) {
    summary[sheet.status as SheetStatus] += 1;
    summary.total += 1;
  }
  return summary;
}

/**
 * The admin approval inbox: sheets awaiting review first, then returned ones,
 * then drafts, for the given assessment (or all assessments when omitted).
 */
export async function loadApprovalQueue(
  schoolId: string,
  assessmentId?: string,
): Promise<ApprovalRow[]> {
  const supabase = await createClient();

  let query = supabase
    .from("score_sheets")
    .select(
      "id, status, assessment_id, class_id, subject_id, submitted_at, reviewed_at, return_comment",
    )
    .eq("school_id", schoolId)
    .order("updated_at", { ascending: false });

  if (assessmentId) query = query.eq("assessment_id", assessmentId);

  const { data: sheets, error } = await query;
  if (error) throw new Error(`Could not load sheets: ${error.message}`);
  if (!sheets?.length) return [];

  const assessmentIds = Array.from(new Set(sheets.map((sheet) => sheet.assessment_id)));
  const classIds = Array.from(new Set(sheets.map((sheet) => sheet.class_id)));
  const subjectIds = Array.from(new Set(sheets.map((sheet) => sheet.subject_id)));

  const [{ data: assessments }, { data: classes }, { data: subjects }, { data: students }, { data: scores }] =
    await Promise.all([
      supabase.from("assessments").select("id, name, score_entry_deadline").in("id", assessmentIds),
      supabase.from("classes").select("id, name").in("id", classIds),
      supabase.from("subjects").select("id, name").in("id", subjectIds),
      supabase.from("students").select("id, class_id").eq("school_id", schoolId).eq("status", "ACTIVE"),
      supabase.from("scores").select("assessment_id, subject_id, student_id").eq("school_id", schoolId),
    ]);

  const assessmentById = new Map((assessments ?? []).map((a) => [a.id, a]));
  const classNameById = new Map((classes ?? []).map((c) => [c.id, c.name]));
  const subjectNameById = new Map((subjects ?? []).map((s) => [s.id, s.name]));
  const studentsByClass = new Map<string, number>();
  for (const student of students ?? []) {
    if (!student.class_id) continue;
    studentsByClass.set(student.class_id, (studentsByClass.get(student.class_id) ?? 0) + 1);
  }

  const enteredByKey = new Map<string, number>();
  for (const score of scores ?? []) {
    const key = `${score.assessment_id}:${score.subject_id}:${score.student_id}`;
    enteredByKey.set(key, 1);
  }

  const order: Record<SheetStatus, number> = { SUBMITTED: 0, RETURNED: 1, DRAFT: 2, APPROVED: 3 };

  return sheets
    .map((sheet) => {
      const assessment = assessmentById.get(sheet.assessment_id);
      const classStudentIds = (students ?? []).filter((s) => s.class_id === sheet.class_id);
      const entered = classStudentIds.filter((student) =>
        enteredByKey.has(`${sheet.assessment_id}:${sheet.subject_id}:${student.id}`),
      ).length;

      return {
        id: sheet.id,
        status: sheet.status as SheetStatus,
        assessmentId: sheet.assessment_id,
        assessmentName: assessment?.name ?? "Assessment",
        deadline: assessment?.score_entry_deadline ?? null,
        classId: sheet.class_id,
        className: classNameById.get(sheet.class_id) ?? "Class",
        subjectId: sheet.subject_id,
        subjectName: subjectNameById.get(sheet.subject_id) ?? "Subject",
        submittedAt: sheet.submitted_at,
        reviewedAt: sheet.reviewed_at,
        returnComment: sheet.return_comment,
        entered,
        students: studentsByClass.get(sheet.class_id) ?? 0,
      };
    })
    .sort((a, b) => order[a.status] - order[b.status] || a.className.localeCompare(b.className));
}
