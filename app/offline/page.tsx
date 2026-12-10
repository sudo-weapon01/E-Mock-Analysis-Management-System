import type { Metadata } from "next";
import Link from "next/link";
import { WifiOff } from "lucide-react";
import { OfflineDrafts } from "@/components/pwa/offline-drafts";

export const metadata: Metadata = {
  title: "Offline",
  description: "You are offline — queued marks stay on this device until you reconnect.",
};

export const dynamic = "force-static";

export default function OfflinePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-primary/95 via-primary to-primary/80 px-4 py-12">
      <div className="w-full max-w-md rounded-3xl bg-background p-6 shadow-2xl sm:p-8">
        <span className="inline-flex rounded-2xl bg-primary/10 p-3 text-primary">
          <WifiOff className="h-6 w-6" aria-hidden />
        </span>
        <h1 className="mt-4 text-2xl font-bold tracking-tight">You are offline</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          E-Mock keeps working without a connection: pages you have already opened stay readable, and
          marks you type are held on this device until the network returns.
        </p>

        <OfflineDrafts />

        <div className="mt-5 flex flex-wrap gap-2 text-sm">
          <Link href="/dashboard" className="font-medium text-primary underline-offset-4 hover:underline">
            Dashboard
          </Link>
          <span className="text-muted-foreground">·</span>
          <Link href="/results" className="font-medium text-primary underline-offset-4 hover:underline">
            Results entry
          </Link>
          <span className="text-muted-foreground">·</span>
          <Link href="/login" className="font-medium text-primary underline-offset-4 hover:underline">
            Sign in
          </Link>
        </div>

        <p className="mt-6 rounded-xl bg-muted/60 p-3 text-xs text-muted-foreground">
          Tip: install the app from your browser menu (or the taskbar icon on Windows) to open it full
          screen like a desktop program, with its own icon and window.
        </p>
      </div>
    </main>
  );
}
