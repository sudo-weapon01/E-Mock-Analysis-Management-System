/**
 * Preview / demo mode.
 *
 * The product is authenticated by Supabase. Two situations have no reachable
 * database but still need a working interface:
 *
 *   1. the sandbox preview (outbound network to Supabase is blocked), and
 *   2. a fresh evaluation where nobody has been given credentials yet.
 *
 * Rather than let the login form fail with "Incorrect email or password", the
 * app can run in an explicit, clearly-labelled preview mode:
 *
 *   - `loginAsDemo(email)` issues a signed session cookie via `lib/demo/session`
 *   - the guards read that cookie and return a synthetic profile + school
 *   - pages render the same deterministic demo dataset used elsewhere
 *
 * Preview mode is OFF by default and never activates in production. It is only
 * trusted when both of these hold:
 *
 *   `EMOCK_PREVIEW_MODE === "true"`  AND  `NODE_ENV !== "production"`
 *
 * so a production deployment can never be logged into with a demo account.
 */
import type { Profile, School } from "@/lib/supabase/database.types";

export type DemoRole = "ADMIN" | "CLASS_TEACHER" | "SUBJECT_TEACHER" | "SUPER_ADMIN";

export interface DemoAccount {
  email: string;
  password: string;
  fullName: string;
  role: DemoRole;
  label: string;
  description: string;
}

/**
 * The demo accounts shown on the login screen in preview mode. The passwords
 * are intentionally simple: they authenticate nothing but a local cookie.
 */
export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    email: "admin@gloryjhs.edu.gh",
    password: "Teacher123!",
    fullName: "Emmanuel Osei-Bonsu",
    role: "ADMIN",
    label: "School admin — Glory JHS",
    description: "Full access: settings, score entry, approvals, reports.",
  },
  {
    email: "yaw.mensah@gloryjhs.edu.gh",
    password: "Teacher123!",
    fullName: "Yaw Mensah",
    role: "CLASS_TEACHER",
    label: "Class teacher — JHS 1A",
    description: "Score entry for their class, reports and analysis.",
  },
  {
    email: "superadmin@emock.app",
    password: "SuperAdmin123!",
    fullName: "Platform Owner",
    role: "SUPER_ADMIN",
    label: "Super Admin",
    description: "Platform overview across every school.",
  },
];

export function isPreviewMode(): boolean {
  if (process.env.NODE_ENV === "production") return false;
  return process.env.EMOCK_PREVIEW_MODE === "true";
}

export function findDemoAccount(email: string): DemoAccount | null {
  const normalised = email.trim().toLowerCase();
  return DEMO_ACCOUNTS.find((account) => account.email === normalised) ?? null;
}

/** Any password is accepted in preview mode, but the email must be a demo one. */
export function authenticateDemo(email: string, password: string): DemoAccount | null {
  const account = findDemoAccount(email);
  if (!account || !password) return null;
  return account;
}

const DEMO_SCHOOL_ID = "demo-school-0000-0000-000000000001";
const DEMO_YEAR = "2026/2027";

/** Synthetic school matching `lib/demo/dataset.ts`. */
export function demoSchool(): School {
  return {
    id: DEMO_SCHOOL_ID,
    name: "Glory Junior High School",
    motto: "Knowledge, Discipline, Service",
    address: "P.O. Box 142, Achimota, Accra",
    phone: "024 266 5367",
    email: "info@gloryjhs.edu.gh",
    logo: null,
    head_teacher_name: "Emmanuel Osei-Bonsu",
    head_teacher_signature: null,
    school_stamp: null,
    region: "Greater Accra",
    district: "Accra Metropolitan",
    status: "ACTIVE",
    suspension_reason: null,
    joined_at: "2026-09-01T00:00:00.000Z",
    setup_completed_at: "2026-09-05T00:00:00.000Z",
    setup_step: 7,
    require_2fa: false,
    session_timeout_minutes: 30,
    score_weight_class: 30,
    score_weight_exam: 70,
    core_subjects: ["English Language", "Mathematics", "Integrated Science", "Social Studies"],
    best_n_electives: 2,
    created_at: "2026-09-01T00:00:00.000Z",
    updated_at: "2026-09-05T00:00:00.000Z",
  };
}

/** Synthetic profile for a demo account (Super Admin has no school). */
export function demoProfile(account: DemoAccount): Profile {
  const isSuper = account.role === "SUPER_ADMIN";
  return {
    id: `demo-profile-${account.email}`,
    full_name: account.fullName,
    role: account.role,
    school_id: isSuper ? null : DEMO_SCHOOL_ID,
    is_active: true,
    must_change_password: false,
    created_at: "2026-09-01T00:00:00.000Z",
    updated_at: "2026-09-01T00:00:00.000Z",
  };
}

/** Demo staff list for the Settings → School users tab. */
export const DEMO_STAFF = [
  { id: "demo-profile-admin", full_name: "Emmanuel Osei-Bonsu", role: "ADMIN" as const, is_active: true },
  { id: "demo-profile-1", full_name: "Yaw Mensah", role: "CLASS_TEACHER" as const, is_active: true },
  { id: "demo-profile-2", full_name: "Adwoa Frimpong", role: "CLASS_TEACHER" as const, is_active: true },
  { id: "demo-profile-3", full_name: "Kwame Boateng", role: "CLASS_TEACHER" as const, is_active: true },
  { id: "demo-profile-4", full_name: "Akosua Owusu", role: "SUBJECT_TEACHER" as const, is_active: true },
  { id: "demo-profile-5", full_name: "Kojo Danso", role: "SUBJECT_TEACHER" as const, is_active: true },
  { id: "demo-profile-6", full_name: "Efua Asante", role: "SUBJECT_TEACHER" as const, is_active: false },
];

export { DEMO_SCHOOL_ID, DEMO_YEAR };
