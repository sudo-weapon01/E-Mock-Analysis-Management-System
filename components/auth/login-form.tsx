"use client";

import { useActionState, useRef, useState } from "react";
import Link from "next/link";
import {
  Eye,
  EyeOff,
  LogIn,
  Mail,
  Lock,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Spinner } from "@/components/ui/loading";
import { login, type LoginState } from "@/lib/auth/actions";
import { cn } from "@/lib/utils";

const initialState: LoginState = { error: null };

export type LoginNotice =
  | "password-changed"
  | "password-reset"
  | "signed-out"
  | "unavailable"
  | null;

const NOTICES: Record<Exclude<LoginNotice, null>, { title: string; body: string }> = {
  "password-changed": { title: "Password updated", body: "Sign in with your new password." },
  "password-reset": {
    title: "Password reset",
    body: "Your password has been changed. Sign in to continue.",
  },
  "signed-out": { title: "Signed out", body: "You have been signed out securely." },
  unavailable: {
    title: "Database unavailable",
    body: "The database could not be reached, so your session could not be checked. Sign in again, or use a demo account below to keep working.",
  },
};

/**
 * Login form.
 *
 * Rendered inside the server page (no useSearchParams/Suspense) so the inputs
 * are part of the server-rendered HTML and work before hydration. The visual
 * layer adds: gradient focus rings, an animated submit button with a progress
 * sweep, a shake on error and a scroll-reveal entrance.
 */
export interface DemoAccountHint {
  email: string;
  password: string;
  label: string;
  description: string;
}

export function LoginForm({
  notice = null,
  email = "",
  demoAccounts = null,
  demoMode = false,
}: {
  notice?: LoginNotice;
  email?: string;
  /** Always offered: the app must never be a dead end without a database. */
  demoAccounts?: DemoAccountHint[] | null;
  /** True when no database is configured at all (rather than merely unusable). */
  demoMode?: boolean;
}) {
  const [state, formAction, pending] = useActionState(login, initialState);
  const formRef = useRef<HTMLFormElement>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const banner = notice ? NOTICES[notice] : null;

  return (
    <div className="relative">
      {/* soft glow behind the card for depth */}
      <div
        aria-hidden
        className="pointer-events-none absolute -inset-4 -z-10 rounded-[2rem] bg-gradient-to-br from-blue-500/15 via-violet-500/10 to-emerald-400/15 blur-2xl"
      />

      {demoAccounts?.length ? (
        <div className="mb-4 animate-fade-up rounded-2xl border border-amber-300/70 bg-amber-50/90 p-3.5 text-xs shadow-soft backdrop-blur dark:border-amber-900 dark:bg-amber-950/50">
          <p className="flex items-center gap-1.5 font-bold text-amber-900 dark:text-amber-200">
            <Sparkles className="h-3.5 w-3.5" />
            {demoMode ? "Preview mode — no database connected" : "Demo accounts"}
          </p>
          <p className="mt-1 leading-relaxed text-amber-800/90 dark:text-amber-200/80">
            {demoMode
              ? "Sign in with any demo account below. You will see the full app running on sample data."
              : "These accounts always work, even if the database is not reachable or has not been seeded. You will see sample data."}
          </p>
          <div className="mt-2.5 space-y-1.5">
            {demoAccounts.map((account) => (
              <button
                key={account.email}
                type="button"
                onClick={() => {
                  const form = formRef.current;
                  const emailInput = form?.elements.namedItem("email") as HTMLInputElement | null;
                  const passwordInput = form?.elements.namedItem("password") as HTMLInputElement | null;
                  if (emailInput) emailInput.value = account.email;
                  if (passwordInput) passwordInput.value = account.password;
                  emailInput?.focus();
                }}
                className="flex w-full items-center justify-between gap-2 rounded-lg border border-amber-300/70 bg-white/70 px-2.5 py-1.5 text-left transition-colors hover:border-amber-500 hover:bg-white dark:border-amber-900 dark:bg-amber-900/30 dark:hover:bg-amber-900/50"
              >
                <span className="min-w-0">
                  <span className="block truncate font-semibold text-amber-950 dark:text-amber-100">
                    {account.label}
                  </span>
                  <span className="block truncate font-mono text-[10px] text-amber-800/80 dark:text-amber-200/70">
                    {account.email} · {account.password}
                  </span>
                </span>
                <span className="shrink-0 rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-white">
                  Use
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <div className="animate-fade-up overflow-hidden rounded-3xl border bg-card/95 shadow-lift backdrop-blur">
        {/* Top accent bar */}
        <div className="h-1 bg-gradient-to-r from-blue-600 via-violet-500 to-emerald-400" />

        <div className="p-6 sm:p-8">
          {/* Heading */}
          <div className="mb-6">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-900 to-violet-700 text-white shadow-md animate-pop">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">Welcome back</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Sign in to your school&apos;s workspace to continue.
            </p>
          </div>

          {banner ? (
            <Alert variant="success" className="mb-5 animate-fade-in">
              <CheckCircle2 className="h-4 w-4" />
              <AlertTitle>{banner.title}</AlertTitle>
              <AlertDescription>{banner.body}</AlertDescription>
            </Alert>
          ) : null}

          <form
            ref={formRef}
            action={formAction}
            className={cn("space-y-5", state.error && "animate-[em-shake_.4s_ease]")}
            noValidate={false}
          >
            {/* Email */}
            <div className="space-y-2">
              <Label htmlFor="email" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Email address
              </Label>
              <div className="group relative">
                <Mail
                  aria-hidden
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-primary"
                />
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  defaultValue={email}
                  placeholder="teacher@school.edu.gh"
                  aria-describedby="email-help"
                  className="h-11 pl-10 transition-shadow focus:shadow-[0_0_0_4px_hsl(var(--primary)/0.12)]"
                />
              </div>
              <p id="email-help" className="text-[11px] text-muted-foreground">
                The email your school administrator registered for you.
              </p>
            </div>

            {/* Password */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="password" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Password
                </Label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-medium text-primary underline-offset-4 hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="group relative">
                <Lock
                  aria-hidden
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-primary"
                />
                <Input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  placeholder="••••••••"
                  onKeyUp={(e) =>
                    setCapsLock(e.getModifierState ? e.getModifierState("CapsLock") : false)
                  }
                  onBlur={() => setCapsLock(false)}
                  aria-describedby={capsLock ? "caps-warning" : undefined}
                  className="h-11 pl-10 pr-11 transition-shadow focus:shadow-[0_0_0_4px_hsl(var(--primary)/0.12)]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
                </button>
              </div>
              {capsLock ? (
                <p id="caps-warning" className="flex items-center gap-1 text-[11px] font-medium text-amber-600 animate-fade-in">
                  <AlertCircle className="h-3 w-3" /> Caps Lock is on
                </p>
              ) : null}
            </div>

            {state.error ? (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Sign-in failed</AlertTitle>
                <AlertDescription>{state.error}</AlertDescription>
              </Alert>
            ) : null}

            <Button
              type="submit"
              size="lg"
              className="sheen group relative w-full overflow-hidden"
              disabled={pending}
            >
              {pending ? (
                <>
                  <Spinner size={16} /> Signing you in…
                </>
              ) : (
                <>
                  Sign in
                  <LogIn className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                </>
              )}
              {pending ? (
                <span
                  aria-hidden
                  className="absolute inset-x-0 bottom-0 h-0.5 bg-white/70"
                  style={{ animation: "em-progress 1.4s ease-in-out infinite" }}
                />
              ) : null}
            </Button>
          </form>

          <div className="mt-6 space-y-3 border-t pt-5">
            <p className="text-center text-xs text-muted-foreground">
              Staff accounts are created by your school administrator.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs">
              <Link href="/verify" className="font-medium text-primary underline-offset-4 hover:underline">
                Verify a report card
              </Link>
              <span className="text-muted-foreground/40">•</span>
              <Link href="/" className="font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
                Back to home
              </Link>
            </div>
          </div>
        </div>
      </div>

      <p className="mt-5 text-center text-[11px] text-muted-foreground">
        Protected by role-based access, rate limiting and optional two-factor authentication.
      </p>
    </div>
  );
}
