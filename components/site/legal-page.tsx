import type { ReactNode } from "react";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { Container } from "@/components/site/section";

/**
 * Shared chrome for the public legal pages (`/privacy`, `/terms`).
 *
 * They used to be bare prose with a "back to home" link, which left them with
 * no navigation at all once someone arrived from a footer link. Same header,
 * container and footer as every other public page now.
 */
export function LegalPage({
  title,
  intro,
  updated,
  children,
}: {
  title: string;
  intro?: string;
  updated: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />

      <main className="flex-1">
        <Container className="py-20">
          <div className="mx-auto max-w-3xl">
            <header className="border-b border-border pb-8">
              <p className="eyebrow text-muted-foreground">Legal</p>
              <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
              {intro ? (
                <p className="mt-3 text-base leading-relaxed text-muted-foreground">{intro}</p>
              ) : null}
              <p className="mt-4 text-xs text-muted-foreground">Last updated {updated}</p>
            </header>

            <article className="mt-10 space-y-8 text-sm leading-relaxed text-muted-foreground">
              {children}
            </article>
          </div>
        </Container>
      </main>

      <SiteFooter />
    </div>
  );
}
