"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { FlaskConical, X } from "lucide-react";
import { useState } from "react";
import { isPreviewMode } from "@/lib/demo/preview";

/**
 * Persistent, low-key reminder that the app is running on demo data with no
 * database. Rendered globally so no screen can be mistaken for live records.
 * Hidden on the marketing pages, which do not depend on a session.
 */
export function PreviewBanner() {
  const pathname = usePathname();
  const [dismissed, setDismissed] = useState(false);

  if (!isPreviewMode() || dismissed) return null;
  if (pathname === "/" || pathname === "/showcase") return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 flex justify-center px-3 pb-3 print:hidden">
      <div className="flex items-center gap-2 rounded-full border border-amber-300/70 bg-amber-50/95 px-3.5 py-1.5 text-[11px] font-medium text-amber-900 shadow-lift backdrop-blur dark:border-amber-900 dark:bg-amber-950/90 dark:text-amber-100">
        <FlaskConical className="h-3.5 w-3.5 shrink-0" />
        <span>
          Preview mode — demo data, no database connected.{" "}
          <Link href="/showcase" className="underline underline-offset-2 hover:no-underline">
            About this build
          </Link>
        </span>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss preview notice"
          className="ml-1 rounded-full p-0.5 opacity-60 transition-opacity hover:opacity-100"
        >
          <X className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}
