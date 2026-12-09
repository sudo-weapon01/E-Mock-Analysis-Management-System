import Link from "next/link";
import {
  GraduationCap,
  BadgeCheck,
  Clock,
  TrendingUp,
  MousePointerClick,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const VALUE_BADGES = [
  { label: "Accurate Results", icon: BadgeCheck },
  { label: "Save Time", icon: Clock },
  { label: "Improve Performance", icon: TrendingUp },
  { label: "Easy to Use", icon: MousePointerClick },
] as const;

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Header */}
      <header className="border-b bg-card/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold leading-tight">E-Mock Analysis</p>
              <p className="text-xs text-muted-foreground">Report Card Management System</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" asChild>
              <Link href="/verify">Verify a Report Card</Link>
            </Button>
            <Button asChild>
              <Link href="/login">Sign in</Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <main className="flex flex-1">
        <section className="mx-auto flex w-full max-w-6xl flex-col items-center justify-center px-4 py-20 text-center">
          <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-accent bg-accent/10 px-4 py-1.5 text-sm font-semibold text-accent-foreground">
            <ShieldCheck className="h-4 w-4" />
            Better Analysis… Brighter Future!
          </span>

          <h1 className="max-w-3xl text-4xl font-extrabold tracking-tight sm:text-5xl md:text-6xl">
            The Smart Choice for Efficient{" "}
            <span className="text-primary">Assessment and Performance Management!</span>
          </h1>

          <p className="mt-6 max-w-2xl text-lg text-muted-foreground">
            Built for Ghanaian Basic/JHS schools — School-Based Assessment (SBA), Mock exams,
            broadsheets, BECE-style report cards and deep performance analytics in one secure,
            easy-to-use system.
          </p>

          {/* Four value badges */}
          <ul className="mt-10 flex flex-wrap items-center justify-center gap-3">
            {VALUE_BADGES.map((badge) => {
              const Icon = badge.icon;
              return (
                <li
                  key={badge.label}
                  className="flex items-center gap-2 rounded-2xl border bg-card px-5 py-3 text-sm font-semibold shadow-sm"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent/20 text-accent-foreground">
                    <Icon className="h-4 w-4" />
                  </span>
                  {badge.label}
                </li>
              );
            })}
          </ul>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <Button size="lg" asChild>
              <Link href="/login">Sign in to your school</Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="/verify">Verify a Report Card</Link>
            </Button>
          </div>

          <p className="mt-8 text-sm text-muted-foreground">
            Lifetime licence — no renewal, no expiry. Works online and offline.
          </p>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t bg-card">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-6 text-sm text-muted-foreground sm:flex-row">
          <p>© {new Date().getFullYear()} E-Mock Analysis &amp; Report Card Management System</p>
          <nav className="flex gap-4" aria-label="Footer">
            <Link href="/privacy" className="hover:text-foreground hover:underline">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-foreground hover:underline">
              Terms of Use
            </Link>
            <Link href="/verify" className="hover:text-foreground hover:underline">
              Verify a Report
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
