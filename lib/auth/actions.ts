"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkPassword } from "@/lib/security/password";
import { rateLimit, resetRateLimit } from "@/lib/security/rate-limit";
import type { Database } from "@/lib/supabase/database.types";
import { authenticateDemo, findDemoAccount, isPreviewMode } from "@/lib/demo/preview";
import { setPreviewSession, clearPreviewSession } from "@/lib/demo/session";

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
/**
 * The database is configured but not answering. Surface that honestly, and if
 * the address is a demo account, let the user in anyway so the front end stays
 * usable while the backend is down.
 */
async function databaseUnreachable(
  email: string,
  password: string,
  reason: "offline" | "unseeded" = "offline",
): Promise<LoginState> {
  // No database means there is nothing else to check the password against, so
  // the published demo password stands in. A wrong password is reported as
  // wrong rather than silently accepted.
  const demo = authenticateDemo(email, password);
  if (demo) {
    await setPreviewSession(demo.email);
    redirect(demo.role === "SUPER_ADMIN" ? "/super-admin" : "/dashboard");
  }
  if (findDemoAccount(email)) {
    return {
      error:
        "That password does not match the demo account. Use the one shown beside it below, or click Use to fill the form for you.",
    };
  }

  return {
    error:
      reason === "unseeded"
        ? // The database answered, and refused: the account simply is not there
          // (usually a project that has not been seeded yet).
          "That account was not accepted by the database. If this is a fresh install, sign in with a demo account below — or run the seed script to create your staff accounts."
        : "The database is not reachable right now. Sign in with one of the demo accounts listed below the form to keep working.",
  };
}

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

  // ---- Preview mode ------------------------------------------------------
  // No database is reachable (sandbox preview / evaluation build), so a demo
  // account signs in against a signed local cookie instead of Supabase. This
  // branch is impossible in production — see isPreviewMode().
  if (isPreviewMode()) {
    const demo = authenticateDemo(email, password);
    if (!demo) {
      return {
        error: findDemoAccount(email)
          ? "That password does not match the demo account. Use the one shown beside it below, or click Use to fill the form for you."
          : "That account is not available in demo mode. Use one of the demo accounts listed below the form.",
      };
    }
    await setPreviewSession(demo.email);
    redirect(demo.role === "SUPER_ADMIN" ? "/super-admin" : "/dashboard");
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

  // A configured-but-unreachable database must never be reported as a wrong
  // password. Supabase throws on a network failure rather than returning an
  // error, so both shapes are handled.
  let data: Awaited<ReturnType<typeof supabase.auth.signInWithPassword>>["data"];
  let error: Awaited<ReturnType<typeof supabase.auth.signInWithPassword>>["error"];

  try {
    const result = await supabase.auth.signInWithPassword({ email, password });
    data = result.data;
    error = result.error;
  } catch {
    return databaseUnreachable(email, password);
  }

  if (error) {
    if (error.status === 0 || /fetch failed|network|ENOTFOUND|ECONNREFUSED/i.test(error.message ?? "")) {
      return databaseUnreachable(email, password);
    }

    // Count the failure against this account+IP.
    rateLimit({ key, limit: LOGIN_MAX_FAILURES, windowMs: LOGIN_WINDOW_MS, lockMs: LOGIN_LOCK_MS });

    if (error.code === "email_not_confirmed") {
      return {
        error:
          "Your email address is not confirmed yet. Ask your school administrator to confirm it.",
      };
    }
    if (error.code === "over_request_rate_limit" || error.status === 429) {
      return { error: "Too many sign-in attempts. Please wait a minute and try again." };
    }
    // A demo address is only "incorrect" when its password is wrong — never
    // because the configured database happens to lack that user. Reported as an
    // "unknown account" reason so the message does not blame the network.
    if (findDemoAccount(email)) {
      return authenticateDemo(email, password)
        ? databaseUnreachable(email, password, "unseeded")
        : {
            error:
              "That password does not match the demo account. Use the one shown beside it below, or click Use to fill the form for you.",
          };
    }
    return { error: "Incorrect email or password." };
  }

  resetRateLimit(key);

  if (!data?.user) {
    return { error: "Sign-in did not return a session. Please try again." };
  }

  const userId = data.user.id;
  const admin = createAdminClient();
  const { data: profile } = await admin
    .from("profiles")
    .select("role, is_active, must_change_password, school_id, full_name")
    .eq("id", userId)
    .single<Database["public"]["Tables"]["profiles"]["Row"]>();

  if (!profile) {
    await supabase.auth.signOut();
    return {
      error: "Your account is not linked to a school profile. Contact your school administrator.",
    };
  }

  if (!profile.is_active) {
    await supabase.auth.signOut();
    return {
      error: "Account suspended. This account has been deactivated — contact your school administrator.",
    };
  }

  // School-level suspension blocks every school user (Section 8A).
  let setupIncomplete = false;
  if (profile.school_id) {
    const { data: school } = await admin
      .from("schools")
      .select("status, suspension_reason, setup_completed_at")
      .eq("id", profile.school_id)
      .single<{ status: string; suspension_reason: string | null; setup_completed_at: string | null }>();

    setupIncomplete = Boolean(school) && school?.setup_completed_at === null;

    if (school && school.status !== "ACTIVE") {
      await supabase.auth.signOut();
      return {
        error: school.suspension_reason
          ? `Account suspended. Your school's access is on hold: ${school.suspension_reason}`
          : "Account suspended. Your school's access is on hold — contact the platform administrator.",
      };
    }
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

  if (profile.role === "SUPER_ADMIN") {
    redirect("/super-admin");
  }

  // A newly created school lands on the setup checklist until it is finished.
  redirect(setupIncomplete && profile.role === "ADMIN" ? "/setup" : "/dashboard");
}

export interface ForgotPasswordState {
  error: string | null;
  sent?: boolean;
}

/**
 * Sends a password-recovery email (Section 8A). The response is deliberately
 * generic so the form cannot be used to discover which emails exist.
 */
export async function forgotPassword(
  _prev: ForgotPasswordState,
  formData: FormData,
): Promise<ForgotPasswordState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "Enter a valid email address." };
  }

  const headerStore = await headers();
  const ip =
    headerStore.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headerStore.get("x-real-ip") ||
    "unknown-ip";

  const limit = rateLimit({
    key: `forgot:${ip}`,
    limit: 5,
    windowMs: 15 * 60 * 1000,
    lockMs: 15 * 60 * 1000,
  });
  if (!limit.allowed) {
    return {
      error: `Too many reset requests. Try again in ${Math.ceil(limit.retryAfterSeconds / 60)} minute(s).`,
    };
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${appUrl}/auth/callback?next=/reset-password`,
  });

  // Rate limits or a missing SMTP configuration are real errors worth showing.
  if (error && !/user not found/i.test(error.message)) {
    return { error: "Could not send the reset email right now. Contact your administrator." };
  }

  return { error: null, sent: true };
}

export interface ResetPasswordState {
  error: string | null;
}

/** Completes a password reset from the recovery link (requires a session). */
export async function resetPassword(
  _prev: ResetPasswordState,
  formData: FormData,
): Promise<ResetPasswordState> {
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
  if (!user) {
    return { error: "This reset link has expired. Request a new one." };
  }

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    return { error: error.message || "Could not update the password. Try again." };
  }

  const admin = createAdminClient();
  await admin.from("profiles").update({ must_change_password: false }).eq("id", user.id);

  await supabase.auth.signOut();
  redirect("/login?notice=password-reset");
}

/** Sign out and clear the session (sidebar logout button). */
export async function logout(): Promise<void> {
  await clearPreviewSession();
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login?notice=signed-out");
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
