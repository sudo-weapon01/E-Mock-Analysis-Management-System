import type { Metadata } from "next";
import { Search, CalendarRange, Keyboard, Send, Printer, QrCode, ShieldCheck } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export const metadata: Metadata = { title: "Help" };

const GUIDES = [
  {
    icon: CalendarRange,
    title: "Setting up a term",
    steps: [
      "Go to Settings → Academic years and create the year (e.g. 2026/2027).",
      "Add Term 1 with start/end dates and mark it as current.",
      "Set the next term begins date — it appears on every report card.",
    ],
  },
  {
    icon: Keyboard,
    title: "Entering scores",
    steps: [
      "Open Results and pick the class, subject and assessment.",
      "Type class scores and exam scores (or one column per paper component).",
      "Totals, grades and positions compute live; use the Absent toggle where needed.",
      "Entries autosave — if you go offline, changes queue and sync automatically.",
    ],
  },
  {
    icon: Send,
    title: "Submitting for approval",
    steps: [
      "When every student has a score or is marked Absent, press Submit.",
      "The sheet locks for you and the head teacher is notified.",
      "If returned, fix the highlighted issues and resubmit before the deadline.",
    ],
  },
  {
    icon: Printer,
    title: "Printing broadsheets & report cards",
    steps: [
      "Broadsheet → choose class and assessment → Print (A4 landscape) or Export to Excel.",
      "Report Cards work only when every score sheet for that assessment is APPROVED.",
      "Bulk-generate a whole class as one merged PDF with a progress bar.",
    ],
  },
  {
    icon: QrCode,
    title: "Verifying a report card",
    steps: [
      "Every report card prints a QR code and a 10-character code.",
      "Anyone can scan it or visit /verify and type the code — no login needed.",
      "A green result means Genuine; red means not found or revoked.",
    ],
  },
  {
    icon: ShieldCheck,
    title: "Account security",
    steps: [
      "Change your password on first login (8+ characters, letters and numbers).",
      "Administrators can require 2FA for admin accounts in Settings → Security.",
      "You are logged out automatically after inactivity — save your work often.",
    ],
  },
];

export default function HelpPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Help</h1>
        <p className="text-sm text-muted-foreground">
          Searchable step-by-step guides for the whole assessment workflow.
        </p>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
        <Input
          className="pl-9"
          placeholder="Search guides… (e.g. approval, QR, term)"
          aria-label="Search guides"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {GUIDES.map((guide) => {
          const Icon = guide.icon;
          return (
            <Card key={guide.title}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Icon className="h-4.5 w-4.5" />
                  </span>
                  {guide.title}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ol className="list-decimal space-y-1.5 pl-5 text-sm text-muted-foreground">
                  {guide.steps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Frequently asked questions</CardTitle>
          <CardDescription>Quick answers to the most common questions.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <div>
            <p className="font-semibold">Why can&apos;t I print report cards yet?</p>
            <p className="text-muted-foreground">
              Report cards unlock only when every subject&apos;s score sheet for that class and
              assessment is APPROVED. The page shows exactly which subjects are pending.
            </p>
          </div>
          <div>
            <p className="font-semibold">I lost internet while entering scores.</p>
            <p className="text-muted-foreground">
              Keep working — entries are stored on this device (offline queue) and sync
              automatically when you reconnect. The badge in the top bar shows pending changes.
            </p>
          </div>
          <div>
            <p className="font-semibold">Does the licence expire?</p>
            <p className="text-muted-foreground">
              No. This is a lifetime licence with no renewal and no expiry.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
