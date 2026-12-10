"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Menu, QrCode, X } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const SECTION_LINKS = [
  { href: "#features", label: "Features", key: "features" },
  { href: "#analytics", label: "Analytics", key: "analytics" },
  { href: "#workflow", label: "How it works", key: "workflow" },
  { href: "#faq", label: "FAQ", key: "faq" },
] as const;

const PAGE_LINKS = [
  { href: "/verify", label: "Verify a report card" },
  { href: "/privacy", label: "Privacy policy" },
  { href: "/terms", label: "Terms of use" },
] as const;

/**
 * The one public site header.
 *
 * Transparent-ish over the hero, then a solid `bg-background/90` bar with a
 * hairline border and blur once scrolled — which also keeps the links readable
 * while the dark Analytics section scrolls underneath.
 *
 * Section anchors only make sense on the landing page, so they are switched on
 * automatically there and replaced by real page links everywhere else.
 */
export function SiteHeader({ showSections }: { showSections?: boolean }) {
  const pathname = usePathname();
  const sections = showSections ?? pathname === "/";

  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Highlight the section currently in view (landing page only).
  //
  // A thin horizontal band sits just under the sticky header: whichever
  // section covers that band is the one being read. Because the band is
  // strictly between the top of the viewport and 40 % of its height, exactly
  // one section can normally own it, and once the reader scrolls past the last
  // section (FAQ) nothing intersects — so nothing stays underlined, which is
  // what used to happen ("How it works" stuck while reading the closing
  // banner).
  useEffect(() => {
    if (!sections || typeof IntersectionObserver === "undefined") {
      setActive(null);
      return;
    }
    const targets = SECTION_LINKS.map((link) => document.getElementById(link.key)).filter(
      (el): el is HTMLElement => Boolean(el),
    );
    if (!targets.length) return;

    const visible = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target.id);
          else visible.delete(entry.target.id);
        }
        const next = SECTION_LINKS.map((link) => link.key).find((key) => visible.has(key)) ?? null;
        setActive(next);
      },
      { rootMargin: "-88px 0px -60% 0px", threshold: 0 },
    );
    targets.forEach((target) => observer.observe(target));
    return () => observer.disconnect();
  }, [sections]);

  const close = useCallback(() => {
    setOpen(false);
    triggerRef.current?.focus();
  }, []);

  // Focus management for the mobile panel: move focus in, keep Tab inside,
  // close on Escape, and lock the page behind it.
  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel?.querySelector<HTMLElement>("a, button")?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
        return;
      }
      if (event.key !== "Tab" || !panel) return;
      const focusable = panel.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, close]);

  const mobileLinks = sections
    ? [...SECTION_LINKS, { href: "/verify", label: "Verify a report card" }]
    : PAGE_LINKS;

  return (
    <header
      className={cn(
        "sticky top-0 z-40 transition-colors duration-300",
        scrolled || open
          ? "border-b border-border bg-background/90 shadow-sm backdrop-blur supports-[backdrop-filter]:bg-background/80"
          : "border-b border-transparent bg-background/70 backdrop-blur-sm",
      )}
    >
      <div className="container-page relative z-50 flex h-16 items-center justify-between gap-3">
        <Logo href="/" size="md" subtitle={false} />

        <nav className="hidden items-center gap-1 md:flex" aria-label={sections ? "Sections" : "Site"}>
          {sections
            ? SECTION_LINKS.map((link) => (
                <a
                  key={link.key}
                  href={link.href}
                  aria-current={active === link.key ? "true" : undefined}
                  className={cn(
                    "relative rounded-[10px] px-3 py-2 text-sm font-medium transition-colors",
                    active === link.key
                      ? "text-primary"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {link.label}
                  <span
                    aria-hidden
                    className={cn(
                      "absolute inset-x-3 -bottom-0.5 h-0.5 origin-left rounded-full bg-primary transition-transform duration-300",
                      active === link.key ? "scale-x-100" : "scale-x-0",
                    )}
                  />
                </a>
              ))
            : PAGE_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={pathname === link.href ? "page" : undefined}
                  className={cn(
                    "rounded-[10px] px-3 py-2 text-sm font-medium transition-colors",
                    pathname === link.href
                      ? "text-primary"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {link.label}
                </Link>
              ))}
        </nav>

        <div className="flex items-center gap-2">
          {sections ? (
            <Button variant="ghost" size="sm" className="hidden sm:inline-flex" asChild>
              <Link href="/verify">
                <QrCode className="h-4 w-4" aria-hidden /> Verify a report card
              </Link>
            </Button>
          ) : null}
          <Button size="sm" asChild>
            <Link href="/login">
              Sign in <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </Button>
          <button
            ref={triggerRef}
            type="button"
            onClick={() => (open ? close() : setOpen(true))}
            aria-expanded={open}
            aria-controls={open ? "site-mobile-menu" : undefined}
            aria-label={open ? "Close menu" : "Open menu"}
            className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] border border-border text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background md:hidden"
          >
            {open ? <X className="h-5 w-5" aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}
          </button>
        </div>
      </div>

      {/* Mobile menu: modal panel, closes on link click, Escape returns focus. */}
      {open ? (
        <div className="md:hidden">
          <button
            type="button"
            aria-hidden
            tabIndex={-1}
            onClick={close}
            className="fixed inset-0 top-16 z-40 cursor-default bg-foreground/20 backdrop-blur-[1px]"
          />
          <div
            id="site-mobile-menu"
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label="Site menu"
            className="relative z-50 border-t border-border bg-background shadow-lg"
          >
            <nav className="container-page flex flex-col gap-1 py-3" aria-label="Mobile">
              {mobileLinks.map((link) =>
                sections ? (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={close}
                    className="flex min-h-11 items-center rounded-[10px] px-3 text-sm font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {link.label}
                  </a>
                ) : (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={close}
                    className="flex min-h-11 items-center rounded-[10px] px-3 text-sm font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {link.label}
                  </Link>
                ),
              )}
              <div className="mt-2 flex flex-col gap-2 border-t border-border pt-3">
                {sections ? (
                  <Button variant="outline" className="w-full" asChild>
                    <Link href="/verify" onClick={close}>
                      <QrCode className="h-4 w-4" aria-hidden /> Verify a report card
                    </Link>
                  </Button>
                ) : null}
                <Button className="w-full" asChild>
                  <Link href="/login" onClick={close}>
                    Sign in
                  </Link>
                </Button>
              </div>
            </nav>
          </div>
        </div>
      ) : null}
    </header>
  );
}
