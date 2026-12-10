"use client";

import { useId } from "react";
import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

/**
 * Circular progress gauge with a gradient arc, animated sweep and a glowing
 * tip. Used for pass rates, cohort performance and per-subject health.
 *
 * The value + short label are centred **inside** the ring with an absolutely
 * positioned overlay that shares the ring's exact box (previously the overlay
 * was a sibling with zero height, so the text fell to the bottom edge of the
 * ring and collided with the caption). Any longer secondary text goes below
 * the ring as ordinary flow content.
 */
export function RadialGauge({
  value,
  max = 100,
  size = 150,
  thickness,
  label,
  caption,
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
          aria-label={`${label ?? "Value"}: ${value === null ? "no data" : `${value} of ${max}`}`}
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

        {/* Centred inside the ring — shares the ring's box, so it can never
            drift onto the bottom edge. */}
        <div className="absolute inset-0 flex flex-col items-center justify-center px-[18%]">
          <span
            className="font-bold leading-none tabular-nums"
            style={{ fontSize: valueFontSize }}
          >
            {display}
          </span>
          {label ? (
            <span className="mt-1.5 block text-center text-xs font-medium leading-tight text-muted-foreground">
              {label}
            </span>
          ) : null}
        </div>
      </div>

      {caption ? (
        <p className="mt-3 max-w-[220px] text-center text-xs leading-snug text-muted-foreground">
          {caption}
        </p>
      ) : null}
    </div>
  );
}
