"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkPassword } from "@/lib/security/password";
import { rateLimit, resetRateLimit } from "@/lib/security/rate-limit";
import type { Database } from "@/lib/supabase/database.types";

const LOGIN_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const LOGIN_MAX_FAILURES = 5;
const LOGIN_LOCK_MS = 15 * 60 * 1000; // 15-minute lockout after 5 failures

export interface LoginState {
  error: string | null;
  /** seconds the account is locked (when error is a lockout) */
  retryAfter?: number;
}

/**
 * Email + password sign-in with rate limiting (Section 8A):
 * 5 failed attempts per 15 minutes per account+IP → 15-minute lockout.
 */
export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");

  // Best-effort client IP for rate limiting (Vercel/proxy sets these).
  const headerStore = await headers();
  const ip =
    headerStore.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headerStore.get("x-real-ip") ||
    "unknown-ip";

  if (!email || !password) {
    return { error: "Enter your email and password." };
  }

  const key = `login:${email}:${ip}`;

  const preCheck = rateLimit({
    key,
    limit: LOGIN_MAX_FAILURES,
    windowMs: LOGIN_WINDOW_MS,
    lockMs: LOGIN_LOCK_MS,
  });
  if (!preCheck.allowed) {
    return {
      error: `Too many failed attempts. Try again in ${Math.ceil(preCheck.retryAfterSeconds / 60)} minute(s).`,
      retryAfter: preCheck.retryAfterSeconds,
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    // Count the failure against this account+IP.
    rateLimit({ key, limit: LOGIN_MAX_FAILURES, windowMs: LOGIN_WINDOW_MS, lockMs: LOGIN_LOCK_MS });
    return { error: "Invalid email or password." };
  }

  resetRateLimit(key);

  const userId = data.user.id;
  const admin = createAdminClient();
  const { data: profile } = await admin
    .from("profiles")
    .select("role, is_active, must_change_password, school_id, full_name")
    .eq("id", userId)
    .single<Database["public"]["Tables"]["profiles"]["Row"]>();

  if (!profile || !profile.is_active) {
    await supabase.auth.signOut();
    return { error: "This account has been deactivated. Please contact support." };
  }

  // Super Admin: challenge TOTP when a factor is enrolled (Section 8A/Phase 2
  // makes enrolment mandatory — the machinery exists from Phase 1).
  if (profile.role === "SUPER_ADMIN") {
    const { data: mfaData } = await supabase.auth.mfa.listFactors();
    const totp = mfaData?.all.find((f) => f.factor_type === "totp");
    if (totp && totp.status !== "verified") {
      const { data: challenge } = await supabase.auth.mfa.challenge({ factorId: totp.id });
      if (challenge) {
        redirect("/mfa");
      }
    }
  }

  if (profile.must_change_password) {
    redirect("/change-password");
  }

  redirect(profile.role === "SUPER_ADMIN" ? "/super-admin" : "/dashboard");
}

/** Sign out and clear the session (sidebar logout button). */
export async function logout(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export interface ChangePasswordState {
  error: string | null;
  success?: boolean;
}

/** Forced first-login password change (Section 8A). */
export async function changePassword(
  _prev: ChangePasswordState,
  formData: FormData,
): Promise<ChangePasswordState> {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  const check = checkPassword(password);
  if (!check.valid) {
    return { error: check.errors.join(" ") };
  }
  if (password !== confirm) {
    return { error: "Passwords do not match." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    return { error: error.message || "Could not update the password. Try again." };
  }

  // Clear the forced-change flag (column is revoked from `authenticated`,
  // so this runs with the service role key in server code).
  const admin = createAdminClient();
  await admin.from("profiles").update({ must_change_password: false }).eq("id", user.id);

  revalidatePath("/", "layout");
  redirect("/dashboard");
}

/**
 * Verify a TOTP code during login (Phase 1 challenge flow; enrolment UI is
 * part of Phase 2).
 */
export async function verifyMfa(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const code = String(formData.get("code") ?? "").trim();
  if (!/^\d{6}$/.test(code)) {
    return { error: "Enter the 6-digit code from your authenticator app." };
  }

  const supabase = await createClient();
  const { data: mfaData } = await supabase.auth.mfa.listFactors();
  const pending = mfaData?.all.find((f) => f.factor_type === "totp" && f.status === "unverified");

  if (!pending) {
    // No pending challenge — session is already strong enough.
    redirect("/super-admin");
  }

  // Start a fresh challenge for this attempt (supersedes the login challenge).
  const { data: challenge, error: challengeError } = await supabase.auth.mfa.challenge({
    factorId: pending.id,
  });
  if (challengeError || !challenge) {
    return { error: "Could not start verification. Try signing in again." };
  }

  const { error } = await supabase.auth.mfa.verify({
    factorId: pending.id,
    code,
    challengeId: challenge.id,
  });
  if (error) {
    return { error: "That code is not valid or has expired. Try again." };
  }

  redirect("/super-admin");
}
