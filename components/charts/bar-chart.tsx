"use client";

import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { CATEGORY_SERIES, C } from "./palette";

export interface BarDatum {
  label: string;
  value: number | null;
  /** Optional second series (e.g. boys vs girls). */
  secondary?: number | null;
  colour?: string;
  sublabel?: string;
}

/**
 * Animated column chart with gradient fills, rounded caps and an optional
 * comparison series. The value axis sits on the left in its own column, so
 * grid lines never strike through the tick labels.
 */
export function BarChart({
  data,
  max = 100,
  height = 260,
  suffix = "",
  primaryLabel = "Value",
  secondaryLabel,
  showGrid = true,
  showValues = false,
  className,
}: {
  data: BarDatum[];
  max?: number;
  height?: number;
  suffix?: string;
  primaryLabel?: string;
  secondaryLabel?: string;
  showGrid?: boolean;
  /** Print the value above each column (used by the small preview charts). */
  showValues?: boolean;
  className?: string;
}) {
  const [hover, setHover] = useState<number | null>(null);

  const safeMax = useMemo(() => {
    const values = data.flatMap((d) => [d.value ?? 0, d.secondary ?? 0]);
    const peak = Math.max(max, ...values);
    return peak <= 0 ? max : peak;
  }, [data, max]);

  const gridLines = [0, 0.25, 0.5, 0.75, 1];
  const axisWidth = showGrid ? "w-9 sm:w-10" : "w-0";

  return (
    <div className={cn("w-full", className)}>
      {/* Screen-reader equivalent of the visual chart */}
      <p className="sr-only">
        {primaryLabel} by category.{" "}
        {data
          .map((d) =>
            d.value === null
              ? `${d.label}: no data`
              : `${d.label}: ${d.value}${suffix}`,
          )
          .join(". ")}
        .
      </p>

      <div aria-hidden className="mb-3 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: C.blue }} />
          {primaryLabel}
        </span>
        {secondaryLabel ? (
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: C.gold }} />
            {secondaryLabel}
          </span>
        ) : null}
      </div>

      <div aria-hidden className="flex" style={{ height }}>
        {/* Left value axis — labels live here, outside the plot area */}
        <div
          className={cn("relative shrink-0", axisWidth)}
          aria-hidden
        >
          {showGrid
            ? gridLines.map((g) => (
                <span
                  key={`tick-${g}`}
                  className="absolute right-2 -translate-y-1/2 text-[11px] tabular-nums leading-none text-muted-foreground"
                  style={{ bottom: `${g * 100}%` }}
                >
                  {Math.round(safeMax * g)}
                </span>
              ))
            : null}
        </div>

        {/* Plot area */}
        <div className="relative min-w-0 flex-1">
          {showGrid ? (
            <div className="absolute inset-0" aria-hidden>
              {gridLines.map((g) => (
                <div
                  key={`grid-${g}`}
                  className="absolute inset-x-0 border-t border-dashed border-border"
                  style={{ bottom: `${g * 100}%` }}
                />
              ))}
            </div>
          ) : null}

          <div className="relative flex h-full items-end gap-1.5 sm:gap-2.5">
            {data.map((datum, index) => {
              const pct = datum.value === null ? 0 : Math.max(1.5, (datum.value / safeMax) * 100);
              const secPct =
                datum.secondary === null || datum.secondary === undefined
                  ? null
                  : Math.max(1.5, (datum.secondary / safeMax) * 100);
              const colour = datum.colour ?? CATEGORY_SERIES[index % CATEGORY_SERIES.length];
              const active = hover === index;

              return (
                <div
                  key={`${datum.label}-${index}`}
                  className="group relative flex h-full flex-1 cursor-default flex-col justify-end"
                  onMouseEnter={() => setHover(index)}
                  onMouseLeave={() => setHover(null)}
                >
                  {active ? (
                    <div className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-1 -translate-x-1/2 whitespace-nowrap rounded-lg bg-foreground px-2.5 py-1.5 text-[11px] font-medium text-background shadow-lg">
                      <span className="block font-semibold">{datum.label}</span>
                      <span>
                        {primaryLabel}:{" "}
                        {datum.value === null ? "—" : `${datum.value.toFixed(1)}${suffix}`}
                      </span>
                      {secPct !== null ? (
                        <span className="block">
                          {secondaryLabel}: {datum.secondary!.toFixed(1)}
                          {suffix}
                        </span>
                      ) : null}
                    </div>
                  ) : null}

                  {showValues && datum.value !== null ? (
                    <span className="mb-1 text-center text-[11px] font-medium tabular-nums text-muted-foreground">
                      {Math.round(datum.value)}
                      {suffix}
                    </span>
                  ) : null}

                  <div className="relative flex h-full items-end justify-center gap-[3px]">
                    <div
                      className="relative w-full max-w-[38px] origin-bottom rounded-t-md transition-transform duration-200 group-hover:scale-y-[1.03]"
                      style={{
                        height: `${pct}%`,
                        background: `linear-gradient(180deg, ${colour} 0%, ${colour}b3 55%, ${colour}66 100%)`,
                        boxShadow: `0 6px 16px -6px ${colour}80, inset 0 1px 0 rgba(255,255,255,.45)`,
                        animation: `em-grow-bar .8s cubic-bezier(.22,1,.36,1) both`,
                        animationDelay: `${index * 55}ms`,
                      }}
                    >
                      <span className="pointer-events-none absolute inset-x-0 top-0 h-1/3 rounded-t-md bg-gradient-to-b from-white/45 to-transparent" />
                    </div>
                    {secPct !== null ? (
                      <div
                        className="relative w-full max-w-[38px] origin-bottom rounded-t-md"
                        style={{
                          height: `${secPct}%`,
                          background: `linear-gradient(180deg, ${C.gold} 0%, ${C.gold}99 60%, ${C.gold}55 100%)`,
                          boxShadow: `0 6px 16px -6px ${C.gold}80, inset 0 1px 0 rgba(255,255,255,.5)`,
                          animation: `em-grow-bar .8s cubic-bezier(.22,1,.36,1) both`,
                          animationDelay: `${index * 55 + 90}ms`,
                        }}
                      >
                        <span className="pointer-events-none absolute inset-x-0 top-0 h-1/3 rounded-t-md bg-gradient-to-b from-white/45 to-transparent" />
                      </div>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Category labels — aligned with the plot area, never under the axis */}
      <div
        aria-hidden
        className={cn("mt-2 flex gap-1.5 sm:gap-2.5", showGrid ? "pl-9 sm:pl-10" : "pl-0")}
      >
        {data.map((datum, index) => (
          <div key={`label-${index}`} className="min-w-0 flex-1 text-center">
            <p
              className="truncate text-[11px] font-medium leading-tight text-muted-foreground"
              title={datum.label}
            >
              {datum.label}
            </p>
            {datum.sublabel ? (
              <p className="truncate text-[11px] text-muted-foreground/80">{datum.sublabel}</p>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
