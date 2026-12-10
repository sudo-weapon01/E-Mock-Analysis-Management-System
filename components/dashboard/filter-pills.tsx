"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export interface FilterOption {
  value: string;
  label: string;
  hint?: string;
}

/**
 * URL-driven filter pills. Selecting one navigates with ?param=value so every
 * view is shareable/bookmarkable and server-rendered. A spinner appears on the
 * selected pill while the new server render is in flight — this is the
 * "waiting animation" that makes data reloads feel responsive.
 */
export function FilterPills({
  param,
  label,
  options,
  current,
  className,
  size = "md",
}: {
  param: string;
  label?: string;
  options: FilterOption[];
  current: string;
  className?: string;
  size?: "sm" | "md";
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  function select(value: string, hint?: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(param, value);
    else next.delete(param);

    if (hint) {
      // A dependent filter was supplied (e.g. reset subject when class changes).
      const [hintParam, hintValue] = hint.split("=");
      if (hintParam && hintValue !== undefined) next.set(hintParam, hintValue);
    }

    startTransition(() => {
      router.push(`?${next.toString()}`, { scroll: false });
    });
  }

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      {label ? (
        <span className="mr-1 text-xs font-medium uppercase tracking-wider text-on-dark-muted">
          {label}
        </span>
      ) : null}
      {options.map((option) => {
        const active = option.value === current;
        const loadingThis = pending && active;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => select(option.value)}
            aria-pressed={active}
            className={cn(
              "relative inline-flex items-center gap-1.5 overflow-hidden rounded-full border font-medium transition-all duration-200",
              size === "sm" ? "px-2.5 py-1 text-xs" : "px-3 py-1.5 text-xs",
              active
                ? "border-white/60 bg-white text-slate-900 shadow-md scale-[1.03]"
                : "border-white/25 bg-white/10 text-on-dark-muted hover:bg-white/20 hover:-translate-y-0.5",
            )}
          >
            {loadingThis ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

/** Same pills but on a plain (non-gradient) surface, used inside card headers. */
export function CardFilterPills({
  param,
  options,
  current,
  className,
}: {
  param: string;
  options: FilterOption[];
  current: string;
  className?: string;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  return (
    <div className={cn("flex flex-wrap gap-1.5", className)}>
      {options.map((option) => {
        const active = option.value === current;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => {
              const next = new URLSearchParams(params.toString());
              next.set(param, option.value);
              startTransition(() => router.push(`?${next.toString()}`, { scroll: false }));
            }}
            aria-pressed={active}
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition-colors",
              active
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:bg-muted/70",
            )}
          >
            {pending && active ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
