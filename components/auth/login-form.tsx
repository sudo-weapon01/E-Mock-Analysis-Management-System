"use client";

import { useActionState, useRef, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, LogIn, Mail, Lock, ShieldCheck, CheckCircle2, AlertCircle } from "lucide-react";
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
    body: "The database could not be reached, so your session could not be checked. Please try signing in again in a moment.",
  },
};

/**
 * Login form.
 *
 * Rendered inside the server page (no useSearchParams/Suspense) so the inputs
 * are part of the server-rendered HTML and work before hydration.
 *
 * Credentials are never listed on this screen: staff accounts are created by
 * the school administrator, and no demo (least of all a Super Admin) login is
 * exposed publicly.
 */
export function LoginForm({ notice = null, email = "" }: { notice?: LoginNotice; email?: string }) {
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

      <div className="animate-fade-up overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
        {/* Top accent bar */}
        <div className="h-1 bg-primary" />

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
              <Label htmlFor="email" className="text-sm font-medium text-foreground">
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
                  className="h-11 pl-10"
                />
              </div>
              <p id="email-help" className="text-xs text-muted-foreground">
                The email your school administrator registered for you.
              </p>
            </div>

            {/* Password */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="password" className="text-sm font-medium text-foreground">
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
                  className="h-11 pl-10 pr-11"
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
                <p id="caps-warning" className="flex items-center gap-1 text-xs font-medium text-amber-600 animate-fade-in">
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
              className="group relative w-full"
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
            <div className="flex flex-wrap items-center justify-center gap-x-4 text-xs">
              <Link
                href="/verify"
                className="inline-flex min-h-11 items-center font-medium text-primary underline-offset-4 hover:underline"
              >
                Verify a report card
              </Link>
              <Link
                href="/"
                className="inline-flex min-h-11 items-center font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              >
                Back to home
              </Link>
            </div>
          </div>
        </div>
      </div>

      <p className="mt-5 text-center text-xs text-muted-foreground">
        Protected by role-based access, rate limiting and optional two-factor authentication.
      </p>
    </div>
  );
}
