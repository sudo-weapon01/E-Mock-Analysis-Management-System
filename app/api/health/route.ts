import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const REQUIRED_TABLES = [
  "schools",
  "profiles",
  "academic_years",
  "terms",
  "classes",
  "subjects",
  "class_subjects",
  "students",
  "assessments",
  "paper_components",
  "score_sheets",
  "scores",
  "report_meta",
  "report_verifications",
  "grading_scales",
  "remark_templates",
  "announcements",
  "announcement_dismissals",
  "audit_logs",
] as const;

const TIMEOUT_MS = 8000;

/**
 * Deployment health check (Section 12): confirms the environment variables are
 * present, the database answers, and the migrations have been applied.
 * Never returns secret values — only booleans and object names.
 */
export async function GET() {
  const env = {
    NEXT_PUBLIC_SUPABASE_URL: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL),
    NEXT_PUBLIC_SUPABASE_ANON_KEY: Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
    NEXT_PUBLIC_APP_URL: Boolean(process.env.NEXT_PUBLIC_APP_URL),
    SUPABASE_SERVICE_ROLE_KEY: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY),
  };
  const missingEnv = Object.entries(env)
    .filter(([, present]) => !present)
    .map(([name]) => name);

  let reachable = false;
  let migrationsApplied = false;
  const missingTables: string[] = [];
  const missingFunctions: string[] = [];
  let databaseError: string | null = null;

  if (env.NEXT_PUBLIC_SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY) {
    const signal = AbortSignal.timeout(TIMEOUT_MS);
    try {
      const admin = createAdminClient();

      const tableErrors = await Promise.all(
        REQUIRED_TABLES.map(async (table) => {
          const { error } = await admin
            .from(table)
            .select("*", { count: "exact", head: true })
            .abortSignal(signal);
          return error ? table : null;
        }),
      );
      for (const table of tableErrors) if (table) missingTables.push(table);
      reachable = missingTables.length < REQUIRED_TABLES.length;

      // Probe each helper with valid arguments: an existing function returns a
      // value (null for an unknown report code), a missing one raises PGRST202.
      const [superAdmin, schoolId, verify] = await Promise.all([
        admin.rpc("is_super_admin").abortSignal(signal),
        admin.rpc("current_school_id").abortSignal(signal),
        admin.rpc("verify_report_code", { p_code: "__health_check__" }).abortSignal(signal),
      ]);

      const probes: Array<[string, { error: { code?: string; message?: string } | null }]> = [
        ["is_super_admin", superAdmin],
        ["current_school_id", schoolId],
        ["verify_report_code", verify],
      ];
      for (const [name, result] of probes) {
        const code = result.error?.code;
        if (result.error && (code === "PGRST202" || /does not exist/i.test(result.error.message ?? ""))) {
          missingFunctions.push(name);
        }
      }

      migrationsApplied = missingTables.length === 0 && missingFunctions.length === 0;
    } catch (error) {
      databaseError =
        error instanceof Error
          ? error.name === "TimeoutError"
            ? `Database did not respond within ${TIMEOUT_MS / 1000}s`
            : error.message
          : "Unknown database error";
    }
  }

  const ok = missingEnv.length === 0 && reachable && migrationsApplied;
  const status = ok ? "ok" : missingEnv.length > 0 || !reachable ? "error" : "degraded";

  return NextResponse.json(
    {
      status,
      timestamp: new Date().toISOString(),
      environment: { ok: missingEnv.length === 0, checked: env, missing: missingEnv },
      database: {
        reachable,
        migrationsApplied,
        tablesChecked: REQUIRED_TABLES.length,
        missingTables,
        missingFunctions,
        error: databaseError,
      },
    },
    { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
