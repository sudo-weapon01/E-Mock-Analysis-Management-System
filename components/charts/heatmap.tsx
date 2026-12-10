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

/**
 * Five bands, weak → strong, expressed as fractions of the domain so the same
 * scale works for a 0–100 mark matrix and for a small count matrix. Every fill
 * is dark enough for white text (4.6:1 or better), so the number inside a cell
 * is always legible, and the bands are also printed in a colour key with the
 * real numeric ranges.
 */
const BANDS = [
  { key: "weak", to: 0.55, name: "Weak", bg: "#991b1b" },
  { key: "fair", to: 0.65, name: "Fair", bg: "#b45309" },
  { key: "good", to: 0.75, name: "Good", bg: "#4d7c0f" },
  { key: "strong", to: 0.85, name: "Strong", bg: "#15803d" },
  { key: "excellent", to: 1.01, name: "Excellent", bg: "#047857" },
] as const;

/** Text colour that stays readable on a given cell fill. */
function textOn(bg: string) {
  const hex = bg.replace("#", "");
  if (!/^[0-9a-f]{3}$|^[0-9a-f]{6}$/i.test(hex)) return "#ffffff";
  const full =
    hex.length === 3
      ? hex
          .split("")
          .map((c) => c + c)
          .join("")
      : hex;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255);
  const channel = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const luminance = 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
  // 0.18 is the crossover where white/near-black text swap places for contrast.
  return luminance > 0.28 ? "#0f172a" : "#ffffff";
}

/**
 * Heat matrix (classes × subjects, or students × subjects).
 *
 * Accessibility contract:
 * - a real `<table>` with `<caption>`, `<th scope="col">` and `<th scope="row">`;
 * - the value is printed in every cell, so colour is never the only carrier;
 * - cells below `target` are bold, suffixed with "†" and carry a visually
 *   hidden "(below target)" for screen readers, so the flag survives greyscale;
 * - a colour key with the numeric ranges sits under the table.
 */
export function Heatmap({
  columns,
  rows,
  min = 0,
  max = 100,
  suffix = "%",
  target,
  caption,
  colourFor,
  showKey = true,
  className,
  compact = false,
}: {
  columns: HeatmapColumn[];
  rows: HeatmapRow[];
  /** Domain the colour bands are spread across. */
  min?: number;
  max?: number;
  suffix?: string;
  /** Scores under this value are marked as below the school target. */
  target?: number;
  /** Table caption (also read by screen readers). */
  caption?: string;
  colourFor?: (value: number) => string | undefined;
  showKey?: boolean;
  className?: string;
  compact?: boolean;
}) {
  const [hover, setHover] = useState<{ row: number; col: number } | null>(null);
  const columnNames = columns.map((c) => columnParts(c).label);
  const span = max - min || 1;
  const bandFor = (value: number) => {
    const t = Math.max(0, Math.min(1, (value - min) / span));
    return BANDS.find((band) => t < band.to) ?? BANDS[BANDS.length - 1];
  };
  const bandRange = (index: number) => {
    const from = index === 0 ? min : min + BANDS[index - 1].to * span;
    const to = index === BANDS.length - 1 ? max : min + BANDS[index].to * span;
    const round = (n: number) => Math.round(n * 10) / 10;
    return `${round(from)}–${round(to)}`;
  };

  return (
    <div className={cn("min-w-0", className)}>
      <div className="-mx-1 overflow-x-auto px-1 lg:mx-0 lg:overflow-visible lg:px-0">
        <table
          className="w-full min-w-[560px] table-fixed border-separate border-spacing-1 text-xs lg:min-w-0"
          aria-label={caption ?? "Value matrix"}
        >
          <caption className="sr-only">
            {caption ?? `${rows.length} rows by ${columns.length} columns`}. Columns:{" "}
            {columnNames.join(", ")}.{" "}
            {rows
              .map((row) => `${row.label}: ${row.cells.map((v) => v ?? "no data").join(", ")}`)
              .join(". ")}
            .{target !== undefined ? ` Scores below the target of ${target}${suffix} are marked.` : ""}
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
              {columnNames.map((label, index) => (
                <th
                  key={`${label}-${index}`}
                  scope="col"
                  className="whitespace-nowrap px-1 pb-1 text-center text-xs font-medium text-muted-foreground"
                  title={label}
                >
                  <span className="mx-auto block max-w-full truncate">
                    {columnParts(columns[index]).short}
                  </span>
                </th>
              ))}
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
                  const known = value !== null && value !== undefined;
                  const band = known ? bandFor(value) : null;
                  const bg = known ? (colourFor?.(value) ?? band?.bg ?? "#334155") : null;
                  const fg = bg ? textOn(bg) : undefined;
                  const belowTarget = known && target !== undefined && value < target;
                  const isHover = hover?.row === r && hover?.col === c;

                  return (
                    <td key={`${r}-${c}`} className="p-0">
                      <div
                        onMouseEnter={() => setHover({ row: r, col: c })}
                        onMouseLeave={() => setHover(null)}
                        className={cn(
                          "relative flex items-center justify-center gap-0.5 overflow-hidden rounded-md text-center tabular-nums transition-transform duration-150",
                          compact ? "h-7" : "h-9",
                          belowTarget ? "font-bold" : "font-semibold",
                          isHover && "scale-[1.03] ring-2 ring-ring ring-offset-1 ring-offset-card",
                          !known && "bg-muted font-semibold text-muted-foreground",
                        )}
                        style={
                          known
                            ? {
                                background: bg ?? "#334155",
                                color: fg,
                                boxShadow: `0 3px 8px -3px ${bg}99`,
                                animation: "em-fade-in .5s ease both",
                                animationDelay: `${(r + c) * 22}ms`,
                              }
                            : undefined
                        }
                        title={`${row.label} · ${label}: ${known ? `${value}${suffix}` : "—"}${
                          belowTarget ? ` (below target ${target}${suffix})` : ""
                        }`}
                      >
                        {known ? (
                          <span
                            aria-hidden
                            className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/15 via-transparent to-black/20"
                          />
                        ) : null}
                        <span className="relative">
                          {known ? Math.round(value * 10) / 10 : "—"}
                        </span>
                        {belowTarget ? (
                          <span className="relative text-[0.7em] leading-none" aria-hidden>
                            †
                          </span>
                        ) : null}
                        {belowTarget ? (
                          <span className="sr-only"> (below target)</span>
                        ) : null}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showKey ? (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          <p className="text-xs font-medium text-muted-foreground">Colour key</p>
          <ul className="flex flex-wrap items-center gap-x-4 gap-y-1">
            {BANDS.map((band, index) => (
              <li key={band.key} className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                <span
                  aria-hidden
                  className="h-3 w-3 rounded-sm ring-1 ring-black/20"
                  style={{ background: band.bg }}
                />
                <span className="tabular-nums">{bandRange(index)}</span>
                <span className="sr-only"> ({band.name})</span>
              </li>
            ))}
          </ul>
          {target !== undefined ? (
            <p className="text-xs text-muted-foreground">
              <span aria-hidden className="font-semibold">
                †
              </span>{" "}
              below the school target ({target}
              {suffix}) — shown in bold as well as colour
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
