"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

export interface HeatmapRow {
  label: string;
  sublabel?: string;
  cells: (number | null)[];
}

/** A column header: a plain string, or a short label plus the full name. */
export type HeatmapColumn = string | { label: string; short?: string };

function columnParts(column: HeatmapColumn) {
  if (typeof column === "string") return { label: column, short: column };
  return { label: column.label, short: column.short ?? column.label };
}

/** `#rrggbb` for a 0–1 value, red → amber → green. */
function colourForValue(value: number, min: number, max: number) {
  const span = max - min || 1;
  const t = Math.max(0, Math.min(1, (value - min) / span));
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
  // Hex keeps alpha suffixes (`${colour}cc`) valid — an `rgb()` string with a
  // hex alpha appended is invalid CSS and silently dropped the whole gradient,
  // which is why the cells rendered colourless.
  return `#${rgb.map((c) => c.toString(16).padStart(2, "0")).join("")}`;
}

/**
 * Grade-distribution heat matrix (students × subjects, or classes × subjects).
 * Cell colour and intensity encode the value; hover reveals the exact figure.
 *
 * Layout: the table fills its card from `lg` up (subject headers are
 * abbreviated, with the full name in a tooltip). Below `lg` it keeps a fixed
 * minimum width with horizontal scrolling and a sticky name column.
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
  columns: HeatmapColumn[];
  rows: HeatmapRow[];
  min?: number;
  max?: number;
  suffix?: string;
  colourFor?: (value: number) => string | undefined;
  className?: string;
  compact?: boolean;
}) {
  const [hover, setHover] = useState<{ row: number; col: number } | null>(null);

  return (
    <div className={cn("-mx-1 overflow-x-auto px-1 lg:mx-0 lg:overflow-visible lg:px-0", className)}>
      <table
        className="w-full min-w-[560px] table-fixed border-separate border-spacing-1 text-xs lg:min-w-0"
        aria-label="Value matrix"
      >
        <caption className="sr-only">
          {`${rows.length} rows by ${columns.length} columns (${columns
            .map((c) => columnParts(c).label)
            .join(", ")}). `}
          {rows
            .map((row) => `${row.label}: ${row.cells.map((v) => v ?? "no data").join(", ")}`)
            .join(". ")}
        </caption>
        <thead>
          <tr>
            <th
              scope="col"
              className={cn(
                "sticky left-0 z-20 w-[92px] bg-card text-left text-xs font-medium text-muted-foreground lg:static",
                compact ? "h-6" : "h-7",
              )}
            >
              <span className="sr-only">Name</span>
            </th>
            {columns.map((column, index) => {
              const { label, short } = columnParts(column);
              return (
                <th
                  key={`${label}-${index}`}
                  scope="col"
                  className="whitespace-nowrap px-1 pb-1 text-center text-xs font-medium text-muted-foreground"
                  title={label}
                >
                  <span className="mx-auto block max-w-full truncate">{short}</span>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, r) => (
            <tr key={`${row.label}-${r}`}>
              <th
                scope="row"
                className="sticky left-0 z-10 w-[92px] truncate bg-card pr-2 text-left text-xs font-medium lg:static"
              >
                {row.label}
                {row.sublabel ? (
                  <span className="block text-xs font-normal text-muted-foreground">
                    {row.sublabel}
                  </span>
                ) : null}
              </th>
              {columns.map((column, c) => {
                const value = row.cells[c];
                const { label } = columnParts(column);
                const colour =
                  value === null || value === undefined
                    ? null
                    : (colourFor?.(value) ?? colourForValue(value, min, max));
                const isHover = hover?.row === r && hover?.col === c;

                return (
                  <td key={`${r}-${c}`} className="p-0">
                    <div
                      onMouseEnter={() => setHover({ row: r, col: c })}
                      onMouseLeave={() => setHover(null)}
                      className={cn(
                        "relative flex items-center justify-center overflow-hidden rounded-md text-center font-semibold tabular-nums transition-transform duration-150",
                        compact ? "h-7" : "h-9",
                        isHover && "scale-[1.03] ring-2 ring-ring ring-offset-1 ring-offset-card",
                        colour === null && "bg-muted text-muted-foreground",
                      )}
                      style={
                        colour
                          ? {
                              background: colour,
                              color: "#fff",
                              boxShadow: `0 3px 8px -3px color-mix(in srgb, ${colour} 55%, transparent)`,
                              animation: "em-fade-in .5s ease both",
                              animationDelay: `${(r + c) * 22}ms`,
                            }
                          : undefined
                      }
                      title={`${row.label} · ${label}: ${value === null || value === undefined ? "—" : `${value}${suffix}`}`}
                    >
                      {colour ? (
                        <span
                          aria-hidden
                          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/25 via-transparent to-black/10"
                        />
                      ) : null}
                      <span className="relative">{value === null || value === undefined ? "—" : Math.round(value * 10) / 10}</span>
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
