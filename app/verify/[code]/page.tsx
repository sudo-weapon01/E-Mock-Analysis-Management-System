import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { CheckCircle2, XCircle, QrCode } from "lucide-react";
import { createPublicClient } from "@/lib/supabase/public";
import { rateLimit } from "@/lib/security/rate-limit";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { Container } from "@/components/site/section";

export const metadata: Metadata = { title: "Verification result" };
export const dynamic = "force-dynamic";

interface VerificationSnapshot {
  studentName?: string;
  name?: string;
  class?: string;
  className?: string;
  schoolName?: string;
  term?: string;
  assessment?: string;
  aggregate?: number | string;
  average?: number | string;
  position?: number | string;
  issuedAt?: string;
}

function normaliseCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 10);
}

export default async function VerifyCodePage({ params }: { params: Promise<{ code: string }> }) {
  const { code: rawCode } = await params;
  const code = normaliseCode(rawCode);
  const headerStore = await headers();
  const ip =
    headerStore.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headerStore.get("x-real-ip") ||
    "unknown-ip";

  // Rate-limit code guessing (Section 6.14 / 8A): 10 tries per 10 minutes
  // per code+IP, plus 60 per hour per IP across all codes.
  const perCode = rateLimit({ key: `verify:${code}:${ip}`, limit: 10, windowMs: 600_000 });
  const perIp = rateLimit({ key: `verify-ip:${ip}`, limit: 60, windowMs: 3_600_000 });

  let snapshot: VerificationSnapshot | null = null;
  let notFound = false;

  if (!perCode.allowed || !perIp.allowed) {
    notFound = true; // respond like a miss — no oracle for guessers
  } else if (code.length === 10) {
    try {
      const supabase = createPublicClient();
      const { data } = await supabase.rpc("verify_report_code", { p_code: code });
      snapshot = (data as VerificationSnapshot | null) ?? null;
      if (!snapshot) notFound = true;
    } catch {
      notFound = true;
    }
  } else {
    notFound = true;
  }

  const ok = !notFound && snapshot !== null;

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />

      <main className="flex-1 bg-muted/40">
        <Container className="py-20">
          <div className="mx-auto max-w-xl">
            <Link
              href="/verify"
              className="mb-6 inline-flex min-h-11 items-center text-sm font-medium text-primary hover:underline"
            >
              ← Try another code
            </Link>

            <Card>
        <CardHeader>
          <div
            className={`mb-2 flex h-12 w-12 items-center justify-center rounded-2xl ${
              ok ? "bg-green-100 dark:bg-green-950" : "bg-red-100 dark:bg-red-950"
            }`}
          >
            {ok ? (
              <CheckCircle2 className="h-6 w-6 text-green-600" aria-hidden />
            ) : (
              <XCircle className="h-6 w-6 text-destructive" aria-hidden />
            )}
          </div>
          <CardTitle className="text-xl">{ok ? "Genuine report" : "Not found / revoked"}</CardTitle>
          <CardDescription>
            Code: <span className="font-mono font-semibold">{code || "—"}</span>
          </CardDescription>
        </CardHeader>
        <CardContent>
          {ok && snapshot ? (
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              {(
                [
                  ["Student", snapshot.studentName ?? snapshot.name ?? "—"],
                  ["School", snapshot.schoolName ?? "—"],
                  ["Class", snapshot.class ?? snapshot.className ?? "—"],
                  [
                    "Term / assessment",
                    `${snapshot.term ?? "—"}${snapshot.assessment ? ` · ${snapshot.assessment}` : ""}`,
                  ],
                  ["Aggregate", String(snapshot.aggregate ?? "—")],
                  ["Average", String(snapshot.average ?? "—")],
                  ["Position", String(snapshot.position ?? "—")],
                  [
                    "Issued",
                    snapshot.issuedAt
                      ? new Date(snapshot.issuedAt).toLocaleDateString("en-GB")
                      : "—",
                  ],
                ] as const
              ).map(([label, value]) => (
                <div key={label} className="rounded-xl border p-3">
                  <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
                  <dd className="font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="text-sm text-muted-foreground">
              This verification code does not match any genuine, active report — it may be mistyped,
              revoked (the report was re-issued), or fabricated. Double-check the code printed in
              the report footer, or contact the school.
            </p>
          )}

          <div className="mt-6 flex items-center justify-between gap-2">
            <Button variant="outline" asChild>
              <Link href="/verify">
                <QrCode className="h-4 w-4" aria-hidden /> New code
              </Link>
            </Button>
            <Button variant="ghost" asChild>
              <Link href="/">Home</Link>
            </Button>
          </div>
        </CardContent>
            </Card>
          </div>
        </Container>
      </main>

      <SiteFooter />
    </div>
  );
}
