import "server-only";
import { createClient } from "@/lib/supabase/server";

export interface VerificationRecord {
  id: string;
  code: string;
  issuedAt: string;
  isRevoked: boolean;
}

/**
 * Verification codes already issued for an assessment, keyed by student id.
 * The report card page shows the QR for a card only once a code exists — no
 * fabricated codes are ever printed.
 */
export async function loadVerifications(
  schoolId: string,
  assessmentId: string,
): Promise<Map<string, VerificationRecord>> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("report_verifications")
    .select("id, student_id, verification_code, issued_at, is_revoked")
    .eq("school_id", schoolId)
    .eq("assessment_id", assessmentId);

  const map = new Map<string, VerificationRecord>();
  for (const row of data ?? []) {
    map.set(row.student_id, {
      id: row.id,
      code: row.verification_code,
      issuedAt: row.issued_at,
      isRevoked: row.is_revoked,
    });
  }
  return map;
}
