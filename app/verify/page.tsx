import type { Metadata } from "next";
import Link from "next/link";
import { QrCode, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Verify a Report Card" };

export default function VerifyPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-muted/40 px-4 py-10">
      <Link href="/" className="mb-6 text-sm text-primary hover:underline">
        ← Back to home
      </Link>
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10">
            <QrCode className="h-6 w-6 text-primary" />
          </div>
          <CardTitle className="text-xl">Verify a report card</CardTitle>
          <CardDescription>
            Scan the QR code on the report, or type the 10-character verification code printed in
            the footer. No sign-in required.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action="/verify/lookup" method="GET" className="space-y-3">
            <label htmlFor="code" className="text-sm font-medium">
              Verification code
            </label>
            <div className="flex gap-2">
              <Input
                id="code"
                name="code"
                placeholder="e.g. X7K2-M9P4QR"
                required
                maxLength={20}
                autoComplete="off"
                className="uppercase"
              />
              <Button type="submit">
                <Search className="h-4 w-4" /> Verify
              </Button>
            </div>
          </form>
          <p className="mt-4 text-xs text-muted-foreground">
            Only a summary (name, class, school, term, aggregate, average, position) is shown —
            never photos or other personal data. Requests are rate-limited.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
