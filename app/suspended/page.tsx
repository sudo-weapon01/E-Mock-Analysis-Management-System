import Link from "next/link";
import { Phone, MessageCircle, ShieldAlert } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

/** Placeholder developer contact — replace with the real number before launch. */
const SUPPORT_PHONE = "+233 24 266 5367";
const SUPPORT_WHATSAPP = "https://wa.me/233000000000";

export default function SuspendedPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 px-4 py-10">
      <Card className="max-w-lg">
        <CardHeader>
          <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-destructive/10">
            <ShieldAlert className="h-6 w-6 text-destructive" />
          </div>
          <CardTitle className="text-xl">Account suspended</CardTitle>
          <CardDescription>
            This school account has been suspended. Please contact support so we can help you regain
            access.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2 rounded-2xl border bg-muted/50 p-4 text-sm">
            <p className="flex items-center gap-2 font-medium">
              <Phone className="h-4 w-4 text-primary" /> Call: {SUPPORT_PHONE}
            </p>
            <p className="flex items-center gap-2 font-medium">
              <MessageCircle className="h-4 w-4 text-green-600" /> WhatsApp: {SUPPORT_PHONE}
            </p>
            <a
              href={SUPPORT_WHATSAPP}
              className="inline-flex text-primary underline underline-offset-2"
              target="_blank"
              rel="noreferrer"
            >
              Message us on WhatsApp
            </a>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" asChild className="flex-1">
              <Link href="/login">Back to sign in</Link>
            </Button>
            <Button variant="ghost" asChild className="flex-1">
              <Link href="/">Home</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
