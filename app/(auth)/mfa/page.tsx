"use client";

import { useActionState } from "react";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { verifyMfa, type LoginState } from "@/lib/auth/actions";

const initialState: LoginState = { error: null };

export default function MfaPage() {
  const [state, formAction, pending] = useActionState(verifyMfa, initialState);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-xl">
          <ShieldCheck className="h-5 w-5 text-primary" /> Two-factor authentication
        </CardTitle>
        <CardDescription>
          Enter the 6-digit code from your authenticator app (Google Authenticator, Authy, Microsoft
          Authenticator…) to finish signing in.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="code">Authentication code</Label>
            <Input
              id="code"
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              maxLength={6}
              required
              placeholder="123456"
              className="text-center text-lg tracking-[0.4em]"
            />
          </div>

          {state.error ? (
            <Alert variant="destructive">
              <AlertTitle>Verification failed</AlertTitle>
              <AlertDescription>{state.error}</AlertDescription>
            </Alert>
          ) : null}

          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? "Verifying…" : "Verify & sign in"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
