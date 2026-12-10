/**
 * Skip link for keyboard and screen-reader users: the first focusable thing on
 * the page, visually hidden until it receives focus, then a solid navy pill.
 */
export function SkipLink({ href = "#main", label = "Skip to main content" }: { href?: string; label?: string }) {
  return (
    <a
      href={href}
      className="sr-only rounded-[10px] bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-lift focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      {label}
    </a>
  );
}
