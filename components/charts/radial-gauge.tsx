"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";

/**
 * Circular progress gauge with a gradient arc, animated sweep and a glowing
 * tip. Used for pass rates, cohort performance and per-subject health.
 */
export function RadialGauge({
  value,
  max = 100,
  size = 150,
  thickness = 12,
  label,
  caption,
  colour = "#2563eb",
  colourTo = "#7c3aed",
  className,
}: {
  value: number | null;
  max?: number;
  size?: number;
  thickness?: number;
  label?: string;
  caption?: string;
  colour?: string;
  colourTo?: string;
  className?: string;
}) {
  const uid = useId().replace(/[:]/g, "");
  const pct = value === null ? 0 : Math.max(0, Math.min(1, value / max));
  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  const dash = circumference * pct;

  return (
    <div className={cn("flex flex-col items-center", className)}>
      <svg width={size} height={size} className="-rotate-90" role="img" aria-label={`${label ?? "Value"}: ${value === null ? "no data" : `${value} of ${max}`}`}>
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
          strokeOpacity="0.1"
          strokeWidth={thickness}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${uid}-grad)`}
          strokeWidth={thickness}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference}`}
          filter={`url(#${uid}-glow)`}
          style={{
            transition: "stroke-dasharray 1.1s cubic-bezier(.22,1,.36,1)",
          }}
        />
      </svg>

      <div className="relative">
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-2xl font-bold tabular-nums leading-none">
            {value === null ? "—" : `${Math.round(value)}${max === 100 ? "%" : ""}`}
          </span>
          {label ? (
            <span className="mt-1 max-w-[80%] text-xs font-semibold text-muted-foreground">
              {label}
            </span>
          ) : null}
        </div>
      </div>
      {/* Caption sits under the ring so it can never overflow the arc. */}
      {caption ? (
        <span className="mt-2 max-w-[190px] text-center text-xs leading-snug text-muted-foreground">
          {caption}
        </span>
      ) : null}
    </div>
  );
}
