import Link from "next/link";
import { ArrowLeft, Compass, GraduationCap, LifeBuoy, SearchX, ShieldCheck } from "lucide-react";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { Container } from "@/components/site/section";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Page not found" };

const LINKS = [
  { href: "/", label: "Home", hint: "The product site", icon: Compass },
  { href: "/login", label: "Sign in", hint: "Dashboard, results, reports", icon: GraduationCap },
  { href: "/verify", label: "Verify a report card", hint: "Check a printed code", icon: ShieldCheck },
  { href: "/showcase", label: "Product tour", hint: "Every module, previewed", icon: LifeBuoy },
];

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />

      <main className="flex-1">
        <Container className="py-20">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <SearchX className="h-7 w-7" aria-hidden />
            </span>
            <p className="eyebrow mt-6 text-muted-foreground">404 · Not found</p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              We couldn&apos;t find that page
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">
              The address may be mistyped, or the page may have moved since your bookmark was
              saved. Nothing is lost — pick a destination below, or sign in and continue where you
              left off.
            </p>
          </div>

          <div className="mx-auto mt-10 grid max-w-3xl gap-3 sm:grid-cols-2">
            {LINKS.map(({ href, label, hint, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className="group flex items-start gap-3 rounded-2xl border border-border bg-card p-4 shadow-soft transition-colors hover:border-primary/40 hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold group-hover:text-primary">{label}</span>
                  <span className="block text-xs text-muted-foreground">{hint}</span>
                </span>
              </Link>
            ))}
          </div>

          <div className="mx-auto mt-10 flex max-w-3xl flex-col items-center gap-4 sm:flex-row sm:justify-between">
            <Button variant="outline" asChild>
              <Link href="/">
                <ArrowLeft className="mr-2 h-4 w-4" aria-hidden />
                Back to the home page
              </Link>
            </Button>
            <p className="text-xs text-muted-foreground">
              Need help? Call{" "}
              <a href="tel:+233242665367" className="font-medium text-foreground hover:underline">
                024 266 5367
              </a>
            </p>
          </div>
        </Container>
      </main>

      <SiteFooter />
    </div>
  );
}
