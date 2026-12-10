"use client";

import Link from "next/link";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/40 px-4 py-16">
      <div className="w-full max-w-xl rounded-3xl border border-border bg-card p-6 shadow-xl sm:p-8">
        <span className="inline-flex rounded-2xl bg-destructive/10 p-3 text-destructive">
          <AlertTriangle className="h-6 w-6" aria-hidden />
        </span>
        <h1 className="mt-4 text-2xl font-bold tracking-tight">Something went wrong on this screen</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          The rest of the app is fine — this page hit an unexpected error while loading. Try again; if it
          keeps happening, quote the reference below to support.
        </p>
        {error.digest ? (
          <p className="mt-3 rounded-lg bg-muted px-3 py-2 font-mono text-xs text-muted-foreground">
            Reference: {error.digest}
          </p>
        ) : null}
        <div className="mt-5 flex flex-wrap gap-2">
          <Button onClick={reset}>
            <RotateCcw className="h-4 w-4" aria-hidden /> Try again
          </Button>
          <Button variant="outline" asChild>
            <Link href="/dashboard">
              <Home className="h-4 w-4" aria-hidden /> Dashboard
            </Link>
          </Button>
        </div>
        <p className="mt-6 text-xs text-muted-foreground">
          Support: <span className="font-medium text-foreground">+233 24 266 5367</span>
        </p>
      </div>
    </main>
  );
}
