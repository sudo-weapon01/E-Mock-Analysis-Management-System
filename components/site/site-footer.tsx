import Link from "next/link";
import { GraduationCap, Phone } from "lucide-react";
import { cn } from "@/lib/utils";

const PRODUCT_LINKS = [
  { href: "/#features", label: "Features" },
  { href: "/#analytics", label: "Analytics" },
  { href: "/#workflow", label: "How it works" },
  { href: "/showcase", label: "Design showcase" },
];

const ACCESS_LINKS = [
  { href: "/login", label: "Sign in" },
  { href: "/verify", label: "Verify a report card" },
  { href: "/forgot-password", label: "Forgot password" },
];

const LEGAL_LINKS = [
  { href: "/privacy", label: "Privacy policy" },
  { href: "/terms", label: "Terms of use" },
];

function Column({
  title,
  links,
}: {
  title: string;
  links: { href: string; label: string }[];
}) {
  return (
    <div>
      <p className="eyebrow mb-3">{title}</p>
      <ul className="space-y-0.5 text-sm">
        {links.map((link) => (
          <li key={`${title}-${link.href}-${link.label}`}>
            <Link
              href={link.href}
              className="inline-flex min-h-11 items-center rounded-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The one public footer: equal columns, light dividers, muted links. */
export function SiteFooter({ className }: { className?: string }) {
  return (
    <footer className={cn("border-t border-border bg-card", className)}>
      <div className="container-page py-14">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-1">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-primary text-primary-foreground">
                <GraduationCap className="h-5 w-5" aria-hidden />
              </span>
              <div>
                <p className="text-sm font-bold leading-tight">E-Mock Analysis</p>
                <p className="text-xs text-muted-foreground">Report Card Management System</p>
              </div>
            </div>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted-foreground">
              Assessment and performance management for Ghanaian Basic and Junior High Schools.
              Lifetime licence — no renewal, no expiry.
            </p>
            <p className="mt-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground">
              <Phone className="h-4 w-4" aria-hidden /> 024 266 5367
            </p>
          </div>

          <Column title="Product" links={PRODUCT_LINKS} />
          <Column title="Access" links={ACCESS_LINKS} />
          <Column title="Legal" links={LEGAL_LINKS} />
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row">
          <p>© {new Date().getFullYear()} E-Mock Analysis &amp; Report Card Management System</p>
          <p className="italic">Better analysis, brighter future.</p>
        </div>
      </div>
    </footer>
  );
}
