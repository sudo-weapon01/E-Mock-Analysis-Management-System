import type { Metadata } from "next";
import { QrCode, Search, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { Container } from "@/components/site/section";

export const metadata: Metadata = {
  title: "Verify a report card",
  description:
    "Check that an E-Mock Analysis report card is genuine. Enter the 10-character code printed in the report footer — no sign-in required.",
};

export default function VerifyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />

      <main className="flex-1 bg-muted/40">
        <Container className="py-20">
          <div className="mx-auto max-w-xl">
            <div className="mb-8 text-center">
              <span className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <QrCode className="h-6 w-6" aria-hidden />
              </span>
              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Verify a report card</h1>
              <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
                Scan the QR code on the report, or type the 10-character verification code printed
                in the footer. No sign-in required.
              </p>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Enter the verification code</CardTitle>
                <CardDescription>
                  Codes look like <span className="font-mono">X7K2-M9P4QR</span>.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form action="/verify/lookup" method="GET" className="space-y-4">
                  <div className="space-y-1.5">
                    <label htmlFor="code" className="text-sm font-medium text-foreground">
                      Verification code
                    </label>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <Input
                        id="code"
                        name="code"
                        placeholder="e.g. X7K2-M9P4QR"
                        required
                        maxLength={20}
                        autoComplete="off"
                        spellCheck={false}
                        className="h-11 font-mono tracking-wider sm:flex-1"
                      />
                      <Button type="submit" className="gap-2 sm:w-auto">
                        <Search className="h-4 w-4" aria-hidden />
                        Verify
                      </Button>
                    </div>
                  </div>
                </form>

                <p className="mt-5 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
                  <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden />
                  <span>
                    Only a summary (name, class, school, term, aggregate, average, position) is
                    shown — never photos or other personal data. Requests are rate-limited.
                  </span>
                </p>
              </CardContent>
            </Card>
          </div>
        </Container>
      </main>

      <SiteFooter />
    </div>
  );
}
