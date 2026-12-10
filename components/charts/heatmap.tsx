"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

export interface HeatmapRow {
  label: string;
  sublabel?: string;
  cells: (number | null)[];
}

/**
 * Grade-distribution heat matrix (students × subjects, or classes × subjects).
 * Cell colour and intensity encode the value; hover reveals the exact figure.
 * Cells fade in on a diagonal so the grid "paints" itself.
 */
export function Heatmap({
  columns,
  rows,
  min = 0,
  max = 100,
  suffix = "%",
  colourFor,
  className,
  compact = false,
}: {
  columns: string[];
  rows: HeatmapRow[];
  min?: number;
  max?: number;
  suffix?: string;
  colourFor?: (value: number) => string | undefined;
  className?: string;
  compact?: boolean;
}) {
  const [hover, setHover] = useState<{ row: number; col: number } | null>(null);
  const span = max - min || 1;

  const defaultColour = (value: number) => {
    const t = Math.max(0, Math.min(1, (value - min) / span));
    // red → amber → emerald
    const stops = [
      [239, 68, 68],
      [245, 158, 11],
      [234, 179, 8],
      [34, 197, 94],
      [5, 150, 105],
    ];
    const scaled = t * (stops.length - 1);
    const lower = Math.floor(scaled);
    const upper = Math.min(stops.length - 1, lower + 1);
    const mix = scaled - lower;
    const rgb = stops[lower].map((c, i) => Math.round(c + (stops[upper][i] - c) * mix));
    return `rgb(${rgb.join(",")})`;
  };

  return (
    <div className={cn("overflow-x-auto scroll-fade", className)}>
      <table
        className="w-full min-w-[520px] border-separate border-spacing-1 text-xs"
        aria-label="Value matrix"
      >
        <caption className="sr-only">
          {`${rows.length} rows by ${columns.length} columns (${columns.join(", ")}). `}
          {rows.map((row) => `${row.label}: ${row.cells.map((v) => v ?? "no data").join(", ")}`).join(". ")}
        </caption>
        <thead>
          <tr>
            <th className="sticky left-0 z-20 w-[92px] min-w-[92px] bg-card text-left text-[11px] font-medium text-muted-foreground" />
            {columns.map((col) => (
              <th
                key={col}
                className="whitespace-nowrap px-1 pb-1 text-center text-[11px] font-medium text-muted-foreground"
                title={col}
              >
                <span className="mx-auto block max-w-[64px] truncate">{col}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, r) => (
            <tr key={`${row.label}-${r}`}>
              <th className="sticky left-0 z-10 w-[92px] min-w-[92px] truncate bg-card pr-2 text-left text-[11px] font-medium">
                {row.label}
                {row.sublabel ? (
                  <span className="block text-[11px] font-normal text-muted-foreground">
                    {row.sublabel}
                  </span>
                ) : null}
              </th>
              {row.cells.map((value, c) => {
                const colour = value === null ? null : (colourFor?.(value) ?? defaultColour(value));
                const isHover = hover?.row === r && hover?.col === c;
                return (
                  <td key={`${r}-${c}`} className="p-0">
                    <div
                      onMouseEnter={() => setHover({ row: r, col: c })}
                      onMouseLeave={() => setHover(null)}
                      className={cn(
                        "relative flex items-center justify-center rounded-md text-center font-semibold tabular-nums transition-transform duration-150",
                        compact ? "h-7 min-w-[38px]" : "h-9 min-w-[46px]",
                        isHover && "scale-105 ring-2 ring-ring ring-offset-1 ring-offset-card",
                        value === null && "bg-muted/60 text-muted-foreground/60",
                      )}
                      style={
                        colour
                          ? {
                              background: `linear-gradient(145deg, ${colour}, ${colour}cc)`,
                              color: "#fff",
                              boxShadow: `0 3px 8px -3px ${colour}90`,
                              animation: `em-fade-in .5s ease both`,
                              animationDelay: `${(r + c) * 22}ms`,
                            }
                          : undefined
                      }
                      title={`${row.label} · ${columns[c]}: ${value === null ? "—" : `${value}${suffix}`}`}
                    >
                      {value === null ? "—" : `${Math.round(value * 10) / 10}`}
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
