"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { gradeColours } from "./palette";

export interface StackedRow {
  label: string;
  sublabel?: string;
  /** counts keyed by grade (1..9) */
  counts: Record<number, number>;
}

/**
 * 100% stacked bar showing the grade spread per subject. Each segment grows
 * in on load; hovering a segment dims the others and shows a tooltip.
 */
export function StackedGradeBar({
  rows,
  className,
  showLegend = true,
}: {
  rows: StackedRow[];
  className?: string;
  showLegend?: boolean;
}) {
  const [hover, setHover] = useState<{ row: number; grade: number } | null>(null);
  const grades = [1, 2, 3, 4, 5, 6, 7, 8, 9];

  return (
    <div className={cn("space-y-3", className)}>
      {/* Screen-reader equivalent of the 100% stacked bars */}
      <p className="sr-only">
        {rows
          .map((row) => {
            const total = grades.reduce((a, g) => a + (row.counts[g] ?? 0), 0) || 1;
            const parts = grades
              .filter((g) => (row.counts[g] ?? 0) > 0)
              .map((g) => `Grade ${g}: ${Math.round(((row.counts[g] ?? 0) / total) * 100)}%`);
            return `${row.label} — ${parts.join(", ")}`;
          })
          .join(". ")}
      </p>

      {showLegend ? (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
          {grades.map((g) => (
            <span key={g} className="inline-flex items-center gap-1">
              <span
                className="h-2 w-2 rounded-full"
                style={{ background: gradeColours[g] }}
              />
              Grade {g}
            </span>
          ))}
        </div>
      ) : null}

      {rows.map((row, r) => {
        const total = grades.reduce((a, g) => a + (row.counts[g] ?? 0), 0);
        return (
          <div key={`${row.label}-${r}`}>
            <div className="mb-1 flex items-center justify-between gap-2">
              <p className="truncate text-xs font-medium" title={row.label}>
                {row.label}
                {row.sublabel ? (
                  <span className="ml-1.5 font-normal text-muted-foreground">{row.sublabel}</span>
                ) : null}
              </p>
              <p className="shrink-0 text-[10px] tabular-nums text-muted-foreground">
                {total} entries
              </p>
            </div>
            <div className="relative flex h-6 overflow-hidden rounded-md bg-muted/50 shadow-inner">
              {grades.map((g, gi) => {
                const count = row.counts[g] ?? 0;
                if (!count) return null;
                const pct = (count / total) * 100;
                const isHover = hover?.row === r && hover.grade === g;
                return (
                  <div
                    key={g}
                    onMouseEnter={() => setHover({ row: r, grade: g })}
                    onMouseLeave={() => setHover(null)}
                    className="group relative flex items-center justify-center text-[9px] font-semibold text-white/95 transition-opacity duration-150"
                    style={{
                      width: `${pct}%`,
                      background: `linear-gradient(180deg, ${gradeColours[g]}, ${gradeColours[g]}cc)`,
                      boxShadow: "inset 0 1px 0 rgba(255,255,255,.35)",
                      opacity: hover === null || isHover ? 1 : 0.4,
                      animation: `em-fade-in .6s ease both`,
                      animationDelay: `${r * 60 + gi * 40}ms`,
                    }}
                    title={`Grade ${g}: ${count} (${Math.round(pct)}%)`}
                  >
                    {pct > 7 ? count : ""}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
