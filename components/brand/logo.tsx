import Link from "next/link";
import { GraduationCap } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Brand mark used in the app shell, auth screens and landing page.
 * Keeps the logo in one place so the wordmark never drifts.
 */
export function Logo({
  href = "/",
  size = "md",
  invert = false,
  subtitle = true,
  className,
}: {
  href?: string | null;
  size?: "sm" | "md" | "lg";
  invert?: boolean;
  subtitle?: boolean;
  className?: string;
}) {
  const dimensions = {
    sm: { box: "h-8 w-8 rounded-[10px]", icon: "h-4 w-4", title: "text-sm", sub: "text-xs" },
    md: { box: "h-10 w-10 rounded-xl", icon: "h-5 w-5", title: "text-base", sub: "text-xs" },
    lg: { box: "h-12 w-12 rounded-2xl", icon: "h-6 w-6", title: "text-lg", sub: "text-sm" },
  }[size];

  const content = (
    <>
      <span
        className={cn(
          "flex shrink-0 items-center justify-center",
          dimensions.box,
          invert ? "bg-white/15 text-white ring-1 ring-white/25" : "bg-primary text-primary-foreground",
        )}
      >
        <GraduationCap className={dimensions.icon} aria-hidden />
      </span>
      <span className="min-w-0 text-left">
        <span
          className={cn(
            "block font-bold leading-tight tracking-tight",
            dimensions.title,
            invert ? "text-white" : "text-foreground",
          )}
        >
          E-Mock Analysis
        </span>
        {subtitle ? (
          <span
            className={cn(
              "block truncate leading-tight",
              dimensions.sub,
              invert ? "text-on-dark-muted" : "text-muted-foreground",
            )}
          >
            Better analysis, brighter future.
          </span>
        ) : null}
      </span>
    </>
  );

  if (!href) {
    return <div className={cn("flex items-center gap-2.5", className)}>{content}</div>;
  }

  return (
    <Link
      href={href}
      className={cn(
        "flex items-center gap-2.5 rounded-[10px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        className,
      )}
    >
      {content}
    </Link>
  );
}
