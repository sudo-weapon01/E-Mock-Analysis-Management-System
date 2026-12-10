"use client";

import { useId } from "react";
import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

/**
 * Circular progress gauge with a gradient arc, animated sweep and a glowing
 * tip. Used for pass rates, cohort performance and per-subject health.
 *
 * Layout contract (this is what the "76% sits at the bottom edge" bug was
 * about): the ring and its centre label share one `relative` box that is
 * exactly `size × size`. The number and the short label are vertically and
 * horizontally centred inside it, the label never wraps, and the longer
 * caption is ordinary flow text below the ring with 16px of clearance.
 */
export function RadialGauge({
  value,
  max = 100,
  size = 150,
  thickness,
  label,
  caption,
  ariaLabel,
  colour = "#2563eb",
  colourTo = "#7c3aed",
  className,
}: {
  value: number | null;
  max?: number;
  size?: number;
  /** Ring stroke width; defaults to ~8% of the diameter. */
  thickness?: number;
  label?: string;
  caption?: string;
  /** Overrides the generated accessible name for the ring. */
  ariaLabel?: string;
  colour?: string;
  colourTo?: string;
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const stroke = thickness ?? Math.max(8, Math.round(size * 0.08));
  const pct = value === null ? 0 : Math.max(0, Math.min(1, value / max));
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const dash = circumference * pct;
  const display = value === null ? "—" : `${Math.round(value)}${max === 100 ? "%" : ""}`;
  const valueFontSize = Math.max(18, Math.round(size * 0.19));
  const ringStyle: CSSProperties = { width: size, height: size };

  return (
    <div className={cn("flex min-w-0 flex-col items-center text-center", className)}>
      <div className="relative shrink-0" style={ringStyle}>
        <svg
          width={size}
          height={size}
          className="-rotate-90"
          role="img"
          aria-label={
            ariaLabel ??
            (value === null
              ? `${label ?? "Value"}: no data`
              : `${label ? `${label}: ` : ""}${display}${caption ? `. ${caption}` : ""}`)
          }
        >
          <defs>
            <linearGradient id={`${uid}-grad`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={colour} />
              <stop offset="100%" stopColor={colourTo} />
            </linearGradient>
            <filter id={`${uid}-glow`} x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="3.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.12"
            strokeWidth={stroke}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={`url(#${uid}-grad)`}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${dash} ${circumference}`}
            filter={`url(#${uid}-glow)`}
            style={{ transition: "stroke-dasharray 1.1s cubic-bezier(.22,1,.36,1)" }}
          />
        </svg>

        {/* Absolutely positioned, inset-0: centred on the ring's exact box. */}
        <div
          aria-hidden
          className="absolute inset-0 flex flex-col items-center justify-center gap-4 px-[16%]"
        >
          <span
            className="block leading-none tabular-nums"
            style={{ fontSize: valueFontSize, fontWeight: 700 }}
          >
            {display}
          </span>
          {label ? (
            <span className="block whitespace-nowrap text-xs font-medium leading-none text-muted-foreground">
              {label}
            </span>
          ) : null}
        </div>
      </div>

      {caption ? (
        <p className="mt-4 max-w-[240px] text-center text-xs leading-snug text-muted-foreground">
          {caption}
        </p>
      ) : null}
    </div>
  );
}
