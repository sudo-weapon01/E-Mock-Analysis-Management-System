import Link from "next/link";
import { ArrowLeft, Compass, GraduationCap, LifeBuoy, ShieldCheck } from "lucide-react";

export const metadata = { title: "Page not found" };

const LINKS = [
  { href: "/", label: "Home", hint: "The product site", icon: Compass },
  { href: "/login", label: "Sign in", hint: "Dashboard, results, reports", icon: GraduationCap },
  { href: "/verify", label: "Verify a report card", hint: "Check a printed code", icon: ShieldCheck },
  { href: "/showcase", label: "Product tour", hint: "Every module, previewed", icon: LifeBuoy },
];

export default function NotFound() {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-primary px-4 py-16">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(250,204,21,0.22),transparent_45%),radial-gradient(circle_at_80%_10%,rgba(96,165,250,0.28),transparent_40%),radial-gradient(circle_at_50%_90%,rgba(16,185,129,0.18),transparent_45%)]"
      />
      <div className="relative w-full max-w-2xl rounded-3xl border border-white/15 bg-white/95 p-6 shadow-2xl backdrop-blur sm:p-10">
        <p className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-primary">
          404 · Not found
        </p>
        <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
          We couldn&apos;t find that page
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          The address may be mistyped, or the page may have moved since your bookmark was saved. Nothing
          is lost — pick a destination below, or sign in and continue where you left off.
        </p>

        <div className="mt-6 grid gap-2 sm:grid-cols-2">
          {LINKS.map(({ href, label, hint, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="group flex items-start gap-3 rounded-2xl border border-border bg-card p-3 transition-colors hover:border-primary/40 hover:bg-primary/5"
            >
              <span className="rounded-xl bg-primary/10 p-2 text-primary">
                <Icon className="h-4 w-4" aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold group-hover:text-primary">{label}</span>
                <span className="block text-xs text-muted-foreground">{hint}</span>
              </span>
            </Link>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1 font-medium text-primary underline-offset-4 hover:underline"
          >
            <ArrowLeft className="h-3 w-3" aria-hidden /> Back to the dashboard
          </Link>
          <span>·</span>
          <span>
            Need help? Call <span className="font-medium text-foreground">+233 24 266 5367</span>
          </span>
        </div>
      </div>
    </main>
  );
}
