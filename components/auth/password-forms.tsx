"use client";

import { useActionState } from "react";
import Link from "next/link";
import { ArrowLeft, KeyRound, Loader2, MailCheck, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { PASSWORD_RULES } from "@/lib/security/password";
import {
  forgotPassword,
  resetPassword,
  type ForgotPasswordState,
  type ResetPasswordState,
} from "@/lib/auth/actions";

const forgotInitial: ForgotPasswordState = { error: null };
const resetInitial: ResetPasswordState = { error: null };

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(forgotPassword, forgotInitial);

  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-soft sm:p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Reset your password</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Enter your email address and we&apos;ll send a secure reset link.
        </p>
      </div>

      {state.sent ? (
        <Alert variant="success" className="mb-4">
          <AlertTitle className="flex items-center gap-2">
            <MailCheck className="h-4 w-4" aria-hidden /> Check your inbox
          </AlertTitle>
          <AlertDescription>
            If an account exists for that address, a reset link is on its way. The link expires in 60
            minutes. Nothing arrived? Ask your school administrator to reset it for you.
          </AlertDescription>
        </Alert>
      ) : null}

      <form action={formAction} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="email">Email address</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="teacher@school.edu.gh"
            className="h-11"
          />
        </div>

        {state.error ? (
          <Alert variant="destructive">
            <AlertTitle>Could not send reset email</AlertTitle>
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        ) : null}

        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          ) : (
            <Send className="h-4 w-4" aria-hidden />
          )}
          {pending ? "Sending…" : "Send reset link"}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Back to sign in
        </Link>
      </p>
    </div>
  );
}

export function ResetPasswordForm() {
  const [state, formAction, pending] = useActionState(resetPassword, resetInitial);

  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-soft sm:p-8">
      <div className="mb-6">
        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-foreground">
          <KeyRound className="h-5 w-5 text-primary" aria-hidden /> Choose a new password
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Pick a strong password you have not used before.
        </p>
      </div>

      <form action={formAction} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="password">New password</Label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            placeholder="At least 8 characters"
            className="h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirm">Confirm new password</Label>
          <Input
            id="confirm"
            name="confirm"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            placeholder="Repeat the password"
            className="h-11"
          />
        </div>

        <ul className="grid grid-cols-1 gap-1.5 text-xs text-muted-foreground sm:grid-cols-2">
          {PASSWORD_RULES.map((rule) => (
            <li key={rule.label} className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden />
              {rule.label}
            </li>
          ))}
        </ul>

        {state.error ? (
          <Alert variant="destructive">
            <AlertTitle>Could not update password</AlertTitle>
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        ) : null}

        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
          {pending ? "Saving…" : "Save new password"}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm">
        <Link href="/login" className="font-medium text-primary hover:underline">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
