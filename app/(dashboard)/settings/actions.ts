"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireSchoolAdmin, writeAuditLog } from "@/lib/auth/guards";

const schoolProfileSchema = z.object({
  name: z.string().min(2, "School name is required").max(160),
  motto: z.string().max(240).optional().or(z.literal("")),
  address: z.string().max(300).optional().or(z.literal("")),
  phone: z.string().max(40).optional().or(z.literal("")),
  email: z.string().email("Enter a valid email").optional().or(z.literal("")),
  region: z.string().max(80).optional().or(z.literal("")),
  district: z.string().max(80).optional().or(z.literal("")),
  head_teacher_name: z.string().max(160).optional().or(z.literal("")),
});

export interface SchoolProfileState {
  error: string | null;
  success: boolean;
}

export async function updateSchoolProfile(
  _prev: SchoolProfileState,
  formData: FormData,
): Promise<SchoolProfileState> {
  const ctx = await requireSchoolAdmin();

  const parsed = schoolProfileSchema.safeParse({
    name: formData.get("name"),
    motto: formData.get("motto") ?? "",
    address: formData.get("address") ?? "",
    phone: formData.get("phone") ?? "",
    email: formData.get("email") ?? "",
    region: formData.get("region") ?? "",
    district: formData.get("district") ?? "",
    head_teacher_name: formData.get("head_teacher_name") ?? "",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the form values.", success: false };
  }

  const supabase = await createClient();
  const { data: before } = await supabase
    .from("schools")
    .select("*")
    .eq("id", ctx.school!.id)
    .single();

  const { error } = await supabase
    .from("schools")
    .update({ ...parsed.data, email: parsed.data.email || null })
    .eq("id", ctx.school!.id);

  if (error) {
    return { error: error.message, success: false };
  }

  await writeAuditLog({
    schoolId: ctx.school!.id,
    actorId: ctx.userId,
    action: "SCHOOL_PROFILE_UPDATED",
    entity: "schools",
    entityId: ctx.school!.id,
    before,
    after: parsed.data,
  });

  revalidatePath("/settings");
  revalidatePath("/dashboard");
  return { error: null, success: true };
}

export interface ToggleSecurityState {
  error: string | null;
  success: boolean;
}

/** Section 8A: a school may require 2FA for its admins. */
export async function toggleRequire2fa(
  _prev: ToggleSecurityState,
  formData: FormData,
): Promise<ToggleSecurityState> {
  const ctx = await requireSchoolAdmin();
  const enabled = formData.get("enabled") === "on";

  const supabase = await createClient();
  const { error } = await supabase
    .from("schools")
    .update({ require_2fa: enabled })
    .eq("id", ctx.school!.id);

  if (error) return { error: error.message, success: false };

  await writeAuditLog({
    schoolId: ctx.school!.id,
    actorId: ctx.userId,
    action: enabled ? "REQUIRE_2FA_ENABLED" : "REQUIRE_2FA_DISABLED",
    entity: "schools",
    entityId: ctx.school!.id,
    after: { require_2fa: enabled },
  });

  revalidatePath("/settings");
  return { error: null, success: true };
}
