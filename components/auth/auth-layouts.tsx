import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { BrandPanel } from "@/components/auth/brand-panel";

/**
 * Split-screen shell for the auth screens: brand panel on large screens,
 * compact header above the form on mobile.
 */
export function AuthSplitLayout({ children }: { children: React.ReactNode }) {
  return (
    /*
     * One scroll container for the whole page: the brand aside used to be
     * `overflow-y-auto`, which turned it into a second scroller and let its
     * decorative orbs (`-right-20`) push scrollWidth past clientWidth — a
     * horizontal scrollbar inside the panel. Now the page scrolls naturally,
     * the panel clips its own decoration, and every grid/flex child is
     * `min-w-0` so nothing can be wider than its column.
     */
    <div className="grid min-h-dvh w-full min-w-0 lg:grid-cols-[1.05fr_1fr] xl:grid-cols-[1.15fr_1fr]">
      <BrandPanel />

      <div className="flex min-w-0 flex-col bg-background">
        {/* Compact brand header (mobile / tablet) */}
        <div className="border-b border-border bg-gradient-to-r from-[#1E3A8A] to-[#2563EB] px-5 py-4 lg:hidden">
          <Logo href="/" size="sm" invert />
        </div>

        <main className="flex flex-1 items-center justify-center px-4 py-12 sm:px-8">
          <div className="w-full max-w-md">{children}</div>
        </main>

        <footer className="flex flex-wrap items-center justify-center gap-x-2 px-6 pb-6 text-center text-xs text-muted-foreground">
          <Link href="/privacy" className="hover:text-foreground hover:underline">
            Privacy policy
          </Link>
          {" · "}
          <Link href="/terms" className="hover:text-foreground hover:underline">
            Terms of use
          </Link>
          {" · "}
          <Link href="/verify" className="hover:text-foreground hover:underline">
            Verify a report card
          </Link>
        </footer>
      </div>
    </div>
  );
}

/** Centered card shell used by secondary auth screens (change password, MFA). */
export function AuthCenteredLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center overflow-x-hidden bg-muted/40 px-4 py-10">
      <Logo href="/" className="mb-8" />
      <div className="w-full max-w-md">{children}</div>
      <p className="mt-6 text-center text-xs text-muted-foreground">
        <Link href="/privacy" className="hover:underline">
          Privacy policy
        </Link>{" "}
        ·{" "}
        <Link href="/terms" className="hover:underline">
          Terms of use
        </Link>
      </p>
    </div>
  );
}
