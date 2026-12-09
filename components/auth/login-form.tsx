"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, Loader2, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { login, type LoginState } from "@/lib/auth/actions";

const initialState: LoginState = { error: null };

export type LoginNotice = "password-changed" | "password-reset" | "signed-out" | null;

const NOTICES: Record<Exclude<LoginNotice, null>, { title: string; body: string }> = {
  "password-changed": {
    title: "Password updated",
    body: "Sign in with your new password.",
  },
  "password-reset": {
    title: "Password reset",
    body: "Your password has been changed. Sign in to continue.",
  },
  "signed-out": {
    title: "Signed out",
    body: "You have been signed out securely.",
  },
};

/**
 * Login form. Rendered inside the server page (no useSearchParams/Suspense) so
 * the inputs are part of the server-rendered HTML and work before hydration.
 */
export function LoginForm({
  notice = null,
  email = "",
}: {
  notice?: LoginNotice;
  email?: string;
}) {
  const [state, formAction, pending] = useActionState(login, initialState);
  const [showPassword, setShowPassword] = useState(false);
  const banner = notice ? NOTICES[notice] : null;

  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Sign in</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Use the account created by your school administrator.
        </p>
      </div>

      {banner ? (
        <Alert variant="success" className="mb-4">
          <AlertTitle>{banner.title}</AlertTitle>
          <AlertDescription>{banner.body}</AlertDescription>
        </Alert>
      ) : null}

      <form action={formAction} className="space-y-5" noValidate={false}>
        <div className="space-y-2">
          <Label htmlFor="email">Email address</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            defaultValue={email}
            placeholder="teacher@school.edu.gh"
            aria-describedby="email-help"
          />
          <p id="email-help" className="text-xs text-muted-foreground">
            The email your school administrator registered for you.
          </p>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="password">Password</Label>
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-primary hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              placeholder="••••••••"
              className="pr-11"
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden />
              ) : (
                <Eye className="h-4 w-4" aria-hidden />
              )}
            </button>
          </div>
        </div>

        {state.error ? (
          <Alert variant="destructive">
            <AlertTitle>Sign-in failed</AlertTitle>
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        ) : null}

        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          ) : (
            <LogIn className="h-4 w-4" aria-hidden />
          )}
          {pending ? "Signing in…" : "Sign in"}
        </Button>
      </form>

      <div className="mt-6 space-y-2 border-t border-border pt-5 text-center text-sm text-muted-foreground">
        <p>
          Staff accounts are created by your school administrator.{" "}
          <Link href="/verify" className="font-medium text-primary hover:underline">
            Verify a report card
          </Link>
        </p>
      </div>
    </div>
  );
}
