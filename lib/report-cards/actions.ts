"use server";

import { revalidatePath } from "next/cache";
import { randomInt } from "node:crypto";
import { z } from "zod";
import { requireSession, writeAuditLog } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { loadResultsDataset } from "@/lib/data/results";
import { buildClassRows } from "@/lib/data/analytics";

export interface VerificationResult {
  error: string | null;
  message?: string;
  code?: string;
}

// No 0/O/1/I/L — codes are read aloud and typed by parents on a phone.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function generateCode(): string {
  let code = "";
  for (let i = 0; i < 10; i++) code += ALPHABET[randomInt(ALPHABET.length)];
  return code;
}

const IssueInput = z.object({
  studentId: z.string().uuid(),
  assessmentId: z.string().uuid(),
  classId: z.string().uuid(),
});

/**
 * Issues (or re-issues) a verification code for one student report card. The
 * snapshot is frozen at issue time, so later score edits cannot silently change
 * what a parent verified.
 */
export async function issueVerification(input: unknown): Promise<VerificationResult> {
  const parsed = IssueInput.safeParse(input);
  if (!parsed.success) return { error: "Invalid request." };

  const { profile, school } = await requireSession();
  if (!school) return { error: "No school is linked to your account." };
  if (!["ADMIN", "CLASS_TEACHER"].includes(profile.role)) {
    return { error: "Only the administrator or a class teacher can issue verification codes." };
  }

  const dataset = await loadResultsDataset();
  if (dataset.source !== "live") {
    return { error: "Verification codes need live results — this school has no scores yet." };
  }

  const rows = buildClassRows(dataset, parsed.data.classId, parsed.data.assessmentId);
  const row = rows.find((entry) => entry.student.id === parsed.data.studentId);
  if (!row) return { error: "Student not found in this class." };
  if (row.average === null) {
    return { error: "This student has no marks for the assessment yet." };
  }

  const assessment = dataset.assessments.find((entry) => entry.id === parsed.data.assessmentId);

  const supabase = await createClient();
  const existing = await supabase
    .from("report_verifications")
    .select("id")
    .eq("school_id", school.id)
    .eq("student_id", parsed.data.studentId)
    .eq("assessment_id", parsed.data.assessmentId)
    .maybeSingle();

  const snapshot = {
    studentName: row.student.fullName,
    class: row.student.className,
    term: assessment?.termName ?? null,
    assessment: assessment?.name ?? null,
    aggregate: row.aggregate,
    average: row.average,
    position: row.position,
    cohortSize: row.cohortSize,
    issuedAt: new Date().toISOString(),
  };

  if (existing.data) {
    const { error } = await supabase
      .from("report_verifications")
      .update({ snapshot, is_revoked: false, revoked_at: null, issued_at: new Date().toISOString() })
      .eq("id", existing.data.id)
      .eq("school_id", school.id);

    if (error) return { error: error.message };
    revalidatePath("/report-cards");
    return { error: null, message: "Verification refreshed with the latest results." };
  }

  // Retry a few times in the (very unlikely) event of a code collision.
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = generateCode();
    const { error } = await supabase.from("report_verifications").insert({
      school_id: school.id,
      student_id: parsed.data.studentId,
      assessment_id: parsed.data.assessmentId,
      verification_code: code,
      snapshot,
      is_revoked: false,
    });

    if (!error) {
      await writeAuditLog({
        schoolId: school.id,
        actorId: profile.id,
        action: "REPORT_VERIFICATION_ISSUED",
        entity: "report_verifications",
        entityId: parsed.data.studentId,
        after: { code },
      });
      revalidatePath("/report-cards");
      return { error: null, message: "Verification code issued.", code };
    }

    if (error.code !== "23505") return { error: error.message };
  }

  return { error: "Could not generate a unique code. Try again." };
}

/** Revokes a code so the public /verify page reports it as withdrawn. */
export async function revokeVerification(id: string): Promise<VerificationResult> {
  const parsed = z.string().uuid().safeParse(id);
  if (!parsed.success) return { error: "Invalid code." };

  const { profile, school } = await requireSession();
  if (!school) return { error: "No school is linked to your account." };
  if (profile.role !== "ADMIN") return { error: "Only the school administrator can revoke codes." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("report_verifications")
    .update({ is_revoked: true, revoked_at: new Date().toISOString() })
    .eq("id", parsed.data)
    .eq("school_id", school.id);

  if (error) return { error: error.message };

  await writeAuditLog({
    schoolId: school.id,
    actorId: profile.id,
    action: "REPORT_VERIFICATION_REVOKED",
    entity: "report_verifications",
    entityId: parsed.data,
  });

  revalidatePath("/report-cards");
  return { error: null, message: "Verification code revoked." };
}
