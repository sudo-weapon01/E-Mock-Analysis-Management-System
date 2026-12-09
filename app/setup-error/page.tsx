import type { Metadata } from "next";
import { EnvSetupError } from "@/components/env-setup-error";
import { getEnvErrors } from "@/lib/env";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Setup required" };

/**
 * Reached from the middleware when required environment variables are missing,
 * so every route shows actionable setup instructions instead of a crash.
 */
export default function SetupErrorPage() {
  const errors = getEnvErrors();
  return (
    <EnvSetupError
      errors={
        errors.length > 0
          ? errors
          : ["Environment looks configured — try reloading the page or check /api/health."]
      }
    />
  );
}
