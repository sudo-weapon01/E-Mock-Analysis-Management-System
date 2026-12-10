"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireSession, writeAuditLog } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";

export interface ApprovalResult {
  error: string | null;
  message?: string;
}

const SheetRef = z.object({
  assessmentId: z.string().uuid(),
  classId: z.string().uuid(),
  subjectId: z.string().uuid(),
});

function revalidateWorkflow() {
  revalidatePath("/results");
  revalidatePath("/approvals");
  revalidatePath("/dashboard");
  revalidatePath("/broadsheet");
  revalidatePath("/report-cards");
}

/**
 * Finds (or creates) the sheet row for a class-subject-assessment triple and
 * confirms it belongs to the signed-in user's school.
 */
async function resolveSheet(input: z.infer<typeof SheetRef>, schoolId: string) {
  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("score_sheets")
    .select("id, status")
    .eq("school_id", schoolId)
    .eq("assessment_id", input.assessmentId)
    .eq("class_id", input.classId)
    .eq("subject_id", input.subjectId)
    .maybeSingle();

  if (existing) return { supabase, sheet: existing };

  const { data: created, error } = await supabase
    .from("score_sheets")
    .insert({
      school_id: schoolId,
      assessment_id: input.assessmentId,
      class_id: input.classId,
      subject_id: input.subjectId,
      status: "DRAFT",
    })
    .select("id, status")
    .single();

  if (error || !created) return { supabase, sheet: null, error: error?.message ?? "Could not open the sheet" };
  return { supabase, sheet: created };
}

/**
 * Teacher submits a completed sheet for review. Every active student in the
 * class must have a mark (an explicit "absent" counts as completed), otherwise
 * the sheet is refused with the number still missing.
 */
export async function submitSheet(input: unknown): Promise<ApprovalResult> {
  const parsed = SheetRef.safeParse(input);
  if (!parsed.success) return { error: "Invalid sheet." };

  const { profile, school } = await requireSession();
  if (!school) return { error: "No school is linked to your account." };
  if (!["ADMIN", "CLASS_TEACHER", "SUBJECT_TEACHER"].includes(profile.role)) {
    return { error: "Your role cannot submit score sheets." };
  }

  const { supabase, sheet, error } = await resolveSheet(parsed.data, school.id);
  if (!sheet) return { error: error ?? "Could not open the sheet." };
  if (sheet.status === "SUBMITTED") return { error: "This sheet is already awaiting approval." };
  if (sheet.status === "APPROVED") return { error: "This sheet is approved and locked." };

  // Completeness check.
  const [{ data: students }, { data: scores }] = await Promise.all([
    supabase
      .from("students")
      .select("id")
      .eq("school_id", school.id)
      .eq("class_id", parsed.data.classId)
      .eq("status", "ACTIVE"),
    supabase
      .from("scores")
      .select("student_id")
      .eq("school_id", school.id)
      .eq("assessment_id", parsed.data.assessmentId)
      .eq("subject_id", parsed.data.subjectId),
  ]);

  const entered = new Set((scores ?? []).map((row) => row.student_id));
  const missing = (students ?? []).filter((student) => !entered.has(student.id)).length;
  if ((students ?? []).length === 0) {
    return { error: "This class has no active students yet." };
  }
  if (missing > 0) {
    return {
      error: `${missing} student${missing === 1 ? " has" : "s have"} no mark yet — enter every mark (or mark them absent) before submitting.`,
    };
  }

  const now = new Date().toISOString();
  const { error: updateError } = await supabase
    .from("score_sheets")
    .update({
      status: "SUBMITTED",
      submitted_by: profile.id,
      submitted_at: now,
      return_comment: null,
    })
    .eq("id", sheet.id)
    .eq("school_id", school.id);

  if (updateError) return { error: updateError.message };

  await writeAuditLog({
    schoolId: school.id,
    actorId: profile.id,
    action: "SCORE_SHEET_SUBMITTED",
    entity: "score_sheets",
    entityId: sheet.id,
    after: { assessment: parsed.data.assessmentId, class: parsed.data.classId, subject: parsed.data.subjectId },
  });

  revalidateWorkflow();
  return { error: null, message: "Sheet submitted for approval." };
}

/** Admin approves a submitted (or returned) sheet — it becomes read-only. */
export async function approveSheet(sheetId: string): Promise<ApprovalResult> {
  const { profile, school } = await requireSession();
  if (!school) return { error: "No school is linked to your account." };
  if (profile.role !== "ADMIN") return { error: "Only the school administrator can approve sheets." };
  if (!z.string().uuid().safeParse(sheetId).success) return { error: "Invalid sheet." };

  const supabase = await createClient();
  const { data: sheet } = await supabase
    .from("score_sheets")
    .select("id, status")
    .eq("id", sheetId)
    .eq("school_id", school.id)
    .single();

  if (!sheet) return { error: "Sheet not found." };
  if (sheet.status === "DRAFT") return { error: "This sheet has not been submitted yet." };
  if (sheet.status === "APPROVED") return { error: "Already approved." };

  const { error } = await supabase
    .from("score_sheets")
    .update({
      status: "APPROVED",
      reviewed_by: profile.id,
      reviewed_at: new Date().toISOString(),
      return_comment: null,
    })
    .eq("id", sheetId)
    .eq("school_id", school.id);

  if (error) return { error: error.message };

  await writeAuditLog({
    schoolId: school.id,
    actorId: profile.id,
    action: "SCORE_SHEET_APPROVED",
    entity: "score_sheets",
    entityId: sheetId,
  });

  revalidateWorkflow();
  return { error: null, message: "Sheet approved and locked." };
}

/** Admin returns a sheet with a comment; the teacher can edit and resubmit. */
export async function returnSheet(sheetId: string, comment: string): Promise<ApprovalResult> {
  const { profile, school } = await requireSession();
  if (!school) return { error: "No school is linked to your account." };
  if (profile.role !== "ADMIN") return { error: "Only the school administrator can return sheets." };
  if (!z.string().uuid().safeParse(sheetId).success) return { error: "Invalid sheet." };

  const reason = comment.trim();
  if (reason.length < 5) return { error: "Add a short note telling the teacher what to fix." };

  const supabase = await createClient();
  const { data: sheet } = await supabase
    .from("score_sheets")
    .select("id, status")
    .eq("id", sheetId)
    .eq("school_id", school.id)
    .single();

  if (!sheet) return { error: "Sheet not found." };
  if (sheet.status === "DRAFT") return { error: "This sheet has not been submitted yet." };

  const { error } = await supabase
    .from("score_sheets")
    .update({
      status: "RETURNED",
      reviewed_by: profile.id,
      reviewed_at: new Date().toISOString(),
      return_comment: reason.slice(0, 500),
    })
    .eq("id", sheetId)
    .eq("school_id", school.id);

  if (error) return { error: error.message };

  await writeAuditLog({
    schoolId: school.id,
    actorId: profile.id,
    action: "SCORE_SHEET_RETURNED",
    entity: "score_sheets",
    entityId: sheetId,
    after: { comment: reason },
  });

  revalidateWorkflow();
  return { error: null, message: "Sheet returned to the teacher." };
}

/** Admin reopens an approved sheet so corrections can be made. */
export async function reopenSheet(sheetId: string): Promise<ApprovalResult> {
  const { profile, school } = await requireSession();
  if (!school) return { error: "No school is linked to your account." };
  if (profile.role !== "ADMIN") return { error: "Only the school administrator can reopen sheets." };
  if (!z.string().uuid().safeParse(sheetId).success) return { error: "Invalid sheet." };

  const supabase = await createClient();
  const { data: sheet } = await supabase
    .from("score_sheets")
    .select("id, status")
    .eq("id", sheetId)
    .eq("school_id", school.id)
    .single();

  if (!sheet) return { error: "Sheet not found." };
  if (sheet.status !== "APPROVED") return { error: "Only approved sheets can be reopened." };

  const { error } = await supabase
    .from("score_sheets")
    .update({ status: "DRAFT", reviewed_by: null, reviewed_at: null })
    .eq("id", sheetId)
    .eq("school_id", school.id);

  if (error) return { error: error.message };

  await writeAuditLog({
    schoolId: school.id,
    actorId: profile.id,
    action: "SCORE_SHEET_REOPENED",
    entity: "score_sheets",
    entityId: sheetId,
  });

  revalidateWorkflow();
  return { error: null, message: "Sheet reopened for editing." };
}
