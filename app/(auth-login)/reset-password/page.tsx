import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { ResetPasswordForm } from "@/components/auth/password-forms";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Set a new password — E-Mock Analysis",
};

/**
 * Reached from the recovery email via /auth/callback (which exchanges the code
 * for a short-lived session). Without that session the form would fail, so we
 * show a clear "link expired" state instead.
 */
export default async function ResetPasswordPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
        <div className="mb-4 flex items-center gap-2 text-destructive">
          <AlertTriangle className="h-5 w-5" aria-hidden />
          <h1 className="text-xl font-bold text-foreground">This link is invalid or has expired</h1>
        </div>
        <p className="text-sm text-muted-foreground">
          Password reset links can only be used once and expire after 60 minutes. Request a new one to
          continue.
        </p>
        <Link
          href="/forgot-password"
          className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Request a new reset link
        </Link>
      </div>
    );
  }

  return <ResetPasswordForm />;
}
