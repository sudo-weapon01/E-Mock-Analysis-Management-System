"use client";

import { useActionState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { login, type LoginState } from "@/lib/auth/actions";

const initialState: LoginState = { error: null };

function LoginForm() {
  const searchParams = useSearchParams();
  const notice = searchParams.get("notice");
  const [state, formAction, pending] = useActionState(login, initialState);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Sign in</CardTitle>
        <CardDescription>Use the account created by your school administrator.</CardDescription>
      </CardHeader>
      <CardContent>
        {notice === "password-changed" ? (
          <Alert variant="success" className="mb-4">
            <AlertTitle>Password updated</AlertTitle>
            <AlertDescription>Sign in with your new password.</AlertDescription>
          </Alert>
        ) : null}
        {notice === "verified" ? (
          <Alert variant="info" className="mb-4">
            <AlertTitle>Report verified</AlertTitle>
            <AlertDescription>Sign in to continue to your school.</AlertDescription>
          </Alert>
        ) : null}

        <form action={formAction} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email address</Label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              placeholder="teacher@school.edu.gh"
            />
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="password">Password</Label>
              <Link
                href="/login"
                className="text-xs text-primary hover:underline"
                aria-label="Forgot password — contact your administrator"
              >
                Forgot password?
              </Link>
            </div>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              placeholder="••••••••"
            />
          </div>

          {state.error ? (
            <Alert variant="destructive">
              <AlertTitle>Sign-in failed</AlertTitle>
              <AlertDescription>{state.error}</AlertDescription>
            </Alert>
          ) : null}

          <Button type="submit" className="w-full" disabled={pending}>
            <LogIn className="h-4 w-4" />
            {pending ? "Signing in…" : "Sign in"}
          </Button>
        </form>

        <p className="mt-4 text-center text-sm text-muted-foreground">
          Staff accounts are created by your school administrator.{" "}
          <Link href="/verify" className="text-primary hover:underline">
            Verify a report card instead
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
