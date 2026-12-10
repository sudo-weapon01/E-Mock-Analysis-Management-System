import type { ElementType, ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * The one container used by every public page and section, so left/right
 * edges line up from the hero to the footer.
 */
export function Container({
  children,
  className,
  as: Tag = "div",
}: {
  children: ReactNode;
  className?: string;
  as?: ElementType;
}) {
  return <Tag className={cn("container-page", className)}>{children}</Tag>;
}

/** A page section with the standard vertical rhythm (py-20). */
export function Section({
  children,
  className,
  id,
  as: Tag = "section",
}: {
  children: ReactNode;
  className?: string;
  id?: string;
  as?: ElementType;
}) {
  return (
    <Tag id={id} className={cn("section-y scroll-mt-20", className)}>
      {children}
    </Tag>
  );
}

/** Eyebrow + title + optional lead, centred the same way in every section. */
export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "center",
  tone = "light",
  className,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  align?: "center" | "left";
  tone?: "light" | "dark";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "max-w-2xl",
        align === "center" ? "mx-auto text-center" : "text-left",
        className,
      )}
    >
      {eyebrow ? (
        <p
          className={cn(
            "eyebrow mb-3",
            tone === "dark" ? "text-on-dark-muted" : "text-primary",
          )}
        >
          {eyebrow}
        </p>
      ) : null}
      <h2
        className={cn(
          // Balance the line breaks and keep the measure to ~22 characters so a
          // heading like "Charts that answer the questions heads actually ask"
          // never leaves one orphan word on its own line.
          "max-w-[24ch] text-balance text-2xl font-bold tracking-tight sm:text-3xl",
          align === "center" ? "mx-auto" : "",
          tone === "dark" && "text-white",
        )}
      >
        {title}
      </h2>
      {description ? (
        <p
          className={cn(
            "mt-3 text-base leading-relaxed",
            tone === "dark" ? "text-on-dark-muted" : "text-muted-foreground",
          )}
        >
          {description}
        </p>
      ) : null}
    </div>
  );
}
