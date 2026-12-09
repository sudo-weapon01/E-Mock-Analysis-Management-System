"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireSession, writeAuditLog } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyGateCookie } from "@/lib/auth/session-cookie";
import { computeTotal, gradeFor, DEFAULT_GRADE_SCALE, type GradeBand } from "@/lib/computation/engine";

const ScoreInput = z.object({
  studentId: z.string().uuid(),
  subjectId: z.string().uuid(),
  assessmentId: z.string().uuid(),
  classScore: z.number().min(0).max(100).nullable(),
  examScore: z.number().min(0).max(100).nullable(),
  isAbsent: z.boolean().default(false),
});

const SaveInput = z.object({
  schoolId: z.string().uuid(),
  classId: z.string().uuid(),
  scores: z.array(ScoreInput).max(3000),
});

export interface SaveResult {
  ok: boolean;
  saved: number;
  error?: string;
}

/**
 * Persist score entries and recompute totals, grades and subject positions.
 *
 * This is the "automatic result computation" feature: the browser sends raw
 * class/exam marks, and the server recomputes every derived column so a stale
 * or tampered client can never write an inflated grade.
 */
export async function saveScores(input: unknown): Promise<SaveResult> {
  const parsed = SaveInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, saved: 0, error: "Invalid score payload." };
  }
  const { schoolId, classId, scores } = parsed.data;

  const { profile, school } = await requireSession();
  if (!school || school.id !== schoolId) {
    return { ok: false, saved: 0, error: "You are not permitted to edit this school's scores." };
  }
  if (!["ADMIN", "CLASS_TEACHER", "SUBJECT_TEACHER"].includes(profile.role)) {
    return { ok: false, saved: 0, error: "Your role cannot enter scores." };
  }
  if (!(await verifyGateCookie())) {
    return { ok: false, saved: 0, error: "Your session expired. Refresh the page and try again." };
  }

  // Block edits to approved sheets (approval workflow integrity).
  const supabase = await createClient();
  const { data: approved } = await supabase
    .from("score_sheets")
    .select("subject_id")
    .eq("school_id", schoolId)
    .eq("class_id", classId)
    .eq("status", "APPROVED");
  const lockedSubjects = new Set((approved ?? []).map((s) => s.subject_id));

  const { data: scaleRows } = await supabase
    .from("grading_scales")
    .select("min_score, max_score, grade, remark, is_pass")
    .eq("school_id", schoolId);
  const scale: GradeBand[] = scaleRows?.length
    ? scaleRows.map((b) => ({
        min_score: Number(b.min_score),
        max_score: Number(b.max_score),
        grade: b.grade,
        remark: b.remark,
        is_pass: b.is_pass,
      }))
    : DEFAULT_GRADE_SCALE;

  const admin = createAdminClient();
  const now = new Date().toISOString();
  let saved = 0;

  // First pass: totals + grades per (assessment, subject) so positions are right.
  const prepared = scores
    .filter((s) => !lockedSubjects.has(s.subjectId))
    .map((s) => {
      const total = s.isAbsent
        ? null
        : computeTotal(
            s.classScore,
            s.examScore,
            Number(school.score_weight_class),
            Number(school.score_weight_exam),
          );
      const band = gradeFor(total, scale);
      return {
        school_id: schoolId,
        student_id: s.studentId,
        subject_id: s.subjectId,
        assessment_id: s.assessmentId,
        score_sheet_id: null,
        component_scores: {} as never,
        subject_position: null,
        class_score: s.classScore,
        exam_score: s.examScore,
        total_score: total,
        grade: band?.grade ?? null,
        grade_remark: band?.remark ?? null,
        is_absent: s.isAbsent,
        updated_at: now,
      };
    });

  if (!prepared.length) {
    return {
      ok: false,
      saved: 0,
      error: lockedSubjects.size
        ? "This sheet has been approved and is now locked for editing."
        : "Nothing to save.",
    };
  }

  const { error } = await admin.from("scores").upsert(prepared, {
    onConflict: "student_id,subject_id,assessment_id",
  });

  if (error) return { ok: false, saved: 0, error: error.message };
  saved = prepared.length;

  // Second pass: recompute subject positions for the affected subjects.
  const affected = Array.from(new Set(prepared.map((p) => `${p.assessment_id}:${p.subject_id}`)));

  for (const pair of affected) {
    const [assessmentId, subjectId] = pair.split(":");

    const { data: classStudents } = await supabase
      .from("students")
      .select("id")
      .eq("school_id", schoolId)
      .eq("class_id", classId)
      .eq("status", "ACTIVE");

    const ids = (classStudents ?? []).map((s) => s.id);
    if (!ids.length) continue;

    const { data: totals } = await admin
      .from("scores")
      .select("student_id, total_score, is_absent")
      .eq("assessment_id", assessmentId)
      .eq("subject_id", subjectId)
      .in("student_id", ids);

    const ranked = (totals ?? [])
      .filter((t) => t.total_score !== null && !t.is_absent)
      .sort((a, b) => Number(b.total_score) - Number(a.total_score));

    let lastTotal: number | null = null;
    let lastPos = 0;

    for (let i = 0; i < ranked.length; i += 1) {
      const row = ranked[i];
      const value = Number(row.total_score);
      const position = value === lastTotal ? lastPos : i + 1;
      lastTotal = value;
      lastPos = position;

      await admin
        .from("scores")
        .update({ subject_position: position })
        .eq("assessment_id", assessmentId)
        .eq("subject_id", subjectId)
        .eq("student_id", row.student_id);
    }
  }

  await writeAuditLog({
    schoolId,
    actorId: profile.id,
    action: "SCORES_SAVED",
    entity: "scores",
    entityId: classId,
    after: { count: saved, subjects: affected.length },
  });

  revalidatePath("/results");
  revalidatePath("/analysis");
  revalidatePath("/broadsheet");
  revalidatePath("/rankings");
  revalidatePath("/dashboard");

  return { ok: true, saved };
}

/** Recompute every stored total/grade for an assessment (admin utility). */
export async function recomputeAssessment(schoolId: string, classId: string, assessmentId: string) {
  const { profile, school } = await requireSession();
  if (!school || school.id !== schoolId || profile.role !== "ADMIN") {
    return { ok: false, error: "Only the school admin can recompute results." };
  }

  const supabase = await createClient();
  const { data: rows } = await supabase
    .from("scores")
    .select("id, class_score, exam_score, is_absent")
    .eq("school_id", schoolId)
    .eq("assessment_id", assessmentId);

  const { data: scaleRows } = await supabase
    .from("grading_scales")
    .select("min_score, max_score, grade, remark, is_pass")
    .eq("school_id", schoolId);

  const scale: GradeBand[] = scaleRows?.length
    ? scaleRows.map((b) => ({
        min_score: Number(b.min_score),
        max_score: Number(b.max_score),
        grade: b.grade,
        remark: b.remark,
        is_pass: b.is_pass,
      }))
    : DEFAULT_GRADE_SCALE;

  const admin = createAdminClient();

  for (const row of rows ?? []) {
    const total = row.is_absent
      ? null
      : computeTotal(
          row.class_score === null ? null : Number(row.class_score),
          row.exam_score === null ? null : Number(row.exam_score),
          Number(school.score_weight_class),
          Number(school.score_weight_exam),
        );
    const band = gradeFor(total, scale);
    await admin
      .from("scores")
      .update({ total_score: total, grade: band?.grade ?? null, grade_remark: band?.remark ?? null })
      .eq("id", row.id);
  }

  await writeAuditLog({
    schoolId,
    actorId: profile.id,
    action: "RESULTS_RECOMPUTED",
    entity: "scores",
    entityId: assessmentId,
    after: { rows: rows?.length ?? 0 },
  });

  revalidatePath("/analysis");
  revalidatePath("/broadsheet");
  return { ok: true, updated: rows?.length ?? 0 };
}
