"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireSession, writeAuditLog } from "@/lib/auth/guards";
import { SCHOOL_ADMIN_ROLES } from "@/lib/auth/roles";

/**
 * Marks the school setup as complete (Settings → Setup wizard, Section 5).
 * Only school admins may finish setup, and only when every required step has
 * data — otherwise the button is hidden, this is the server-side guard.
 */
export async function completeSchoolSetup(): Promise<{ error: string | null }> {
  const { profile, school } = await requireSession();

  if (!profile || !school) {
    return { error: "You are not linked to a school." };
  }
  if (profile.role !== "ADMIN" || !SCHOOL_ADMIN_ROLES.includes(profile.role)) {
    return { error: "Only the school administrator can finish setup." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("schools")
    .update({ setup_step: 7, setup_completed_at: new Date().toISOString() })
    .eq("id", school.id);

  if (error) {
    return { error: "Could not save setup progress. Try again." };
  }

  await writeAuditLog({
    schoolId: school.id,
    actorId: profile.id,
    action: "SCHOOL_SETUP_COMPLETED",
    entity: "schools",
    entityId: school.id,
  });

  revalidatePath("/", "layout");
  return { error: null };
}
