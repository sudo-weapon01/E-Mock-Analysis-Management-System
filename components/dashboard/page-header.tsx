import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Consistent page banner for every module: gradient "aurora" panel, blueprint
 * grid, floating glow orbs and a fade-up title. Gives each screen the
 * colourful, dimensional look of the marketing flyer without heavy assets.
 */
export function PageHeader({
  title,
  subtitle,
  icon,
  actions,
  badge,
  variant = "brand",
  children,
}: {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  actions?: ReactNode;
  badge?: ReactNode;
  variant?: "brand" | "gold" | "mint" | "sunset" | "aurora" | "night";
  children?: ReactNode;
}) {
  const gradient = {
    brand: "var(--grad-brand)",
    gold: "var(--grad-gold)",
    mint: "var(--grad-mint)",
    sunset: "var(--grad-sunset)",
    aurora: "var(--grad-aurora)",
    night: "var(--grad-night)",
  }[variant];

  const darkText = variant === "gold";

  return (
    <div
      className="relative isolate overflow-hidden rounded-3xl px-5 py-6 shadow-lift sm:px-7 sm:py-7 animate-fade-up"
      style={{ backgroundImage: gradient }}
    >
      <div className="grid-bg absolute inset-0 opacity-40" aria-hidden />
      <div
        aria-hidden
        className="absolute -right-16 -top-20 h-56 w-56 rounded-full bg-white/15 blur-2xl animate-float-slow"
      />
      <div
        aria-hidden
        className="absolute -bottom-24 left-1/3 h-48 w-48 rounded-full bg-white/10 blur-2xl animate-float"
      />

      <div className="relative flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          {icon ? (
            <div
              className={cn(
                "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl animate-pop",
                darkText ? "bg-black/10 text-slate-900" : "bg-white/15 text-white backdrop-blur",
              )}
            >
              {icon}
            </div>
          ) : null}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1
                className={cn(
                  "text-xl font-bold tracking-tight sm:text-2xl",
                  darkText ? "text-slate-900" : "text-white",
                )}
              >
                {title}
              </h1>
              {badge}
            </div>
            {subtitle ? (
              <p
                className={cn(
                  "mt-1 max-w-2xl text-sm",
                  darkText ? "text-slate-700" : "text-on-dark-muted",
                )}
              >
                {subtitle}
              </p>
            ) : null}
          </div>
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>

      {children ? <div className="relative mt-5">{children}</div> : null}
    </div>
  );
}
