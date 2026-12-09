"use client";

import { useId, useState } from "react";
import { cn } from "@/lib/utils";

export interface DonutSlice {
  label: string;
  value: number;
  colour: string;
}

/**
 * Donut / pie chart with animated arc drawing, a gentle 3D lift on the
 * hovered slice, gradient fills and a centre total. Built from SVG arcs so it
 * has no dependency and stays crisp when printed.
 */
export function DonutChart({
  data,
  size = 220,
  thickness = 30,
  centreLabel,
  centreValue,
  className,
  legend = true,
}: {
  data: DonutSlice[];
  size?: number;
  thickness?: number;
  centreLabel?: string;
  centreValue?: string;
  className?: string;
  legend?: boolean;
}) {
  const uid = useId().replace(/[:]/g, "");
  const [hover, setHover] = useState<number | null>(null);
  const slices = data.filter((d) => d.value > 0);
  const total = slices.reduce((a, d) => a + d.value, 0) || 1;

  const radius = size / 2;
  const inner = radius - thickness;
  let cursor = -90; // start at 12 o'clock

  const active = hover !== null ? slices[hover] : null;

  return (
    <div className={cn("flex flex-wrap items-center gap-5", className)}>
      <div className="relative" style={{ width: size, height: size }}>
        <svg
          viewBox={`0 0 ${size} ${size}`}
          width={size}
          height={size}
          role="img"
          aria-label={`Distribution: ${slices.map((s) => `${s.label} ${s.value}`).join(", ")}`}
        >
          <defs>
            {slices.map((slice, i) => (
              <linearGradient
                key={`${uid}-g-${i}`}
                id={`${uid}-g-${i}`}
                x1="0%"
                y1="0%"
                x2="100%"
                y2="100%"
              >
                <stop offset="0%" stopColor={slice.colour} stopOpacity="0.95" />
                <stop offset="100%" stopColor={slice.colour} stopOpacity="0.65" />
              </linearGradient>
            ))}
            <filter id={`${uid}-shadow`} x="-30%" y="-30%" width="160%" height="160%">
              <feDropShadow dx="0" dy="3" stdDeviation="4" floodOpacity="0.18" />
            </filter>
          </defs>

          {/* Track */}
          <circle
            cx={radius}
            cy={radius}
            r={(radius + inner) / 2}
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.08"
            strokeWidth={thickness}
          />

          <g filter={`url(#${uid}-shadow)`}>
            {slices.map((slice, i) => {
              const sweep = (slice.value / total) * 360;
              const start = cursor;
              cursor += sweep;
              const end = cursor - 0.6; // hairline gap between slices
              const isActive = hover === i;

              const [sx, sy] = polar(radius, radius, radius - thickness / 2, start);
              const [ex, ey] = polar(radius, radius, radius - thickness / 2, end);
              const largeArc = sweep > 180 ? 1 : 0;
              const d = `M ${sx} ${sy} A ${radius - thickness / 2} ${radius - thickness / 2} 0 ${largeArc} 1 ${ex} ${ey}`;

              return (
                <path
                  key={`${slice.label}-${i}`}
                  d={d}
                  fill="none"
                  stroke={`url(#${uid}-g-${i})`}
                  strokeWidth={isActive ? thickness + 7 : thickness}
                  strokeLinecap="round"
                  style={{
                    cursor: "pointer",
                    transition: "stroke-width .2s ease, opacity .2s ease",
                    opacity: hover === null || isActive ? 1 : 0.45,
                    animation: `em-fade-in .7s ease both`,
                    animationDelay: `${i * 90}ms`,
                    filter: isActive
                      ? `drop-shadow(0 6px 10px ${slice.colour}70)`
                      : undefined,
                  }}
                  onMouseEnter={() => setHover(i)}
                  onMouseLeave={() => setHover(null)}
                />
              );
            })}
          </g>
        </svg>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <p className="text-2xl font-bold tabular-nums leading-none animate-pop">
            {active ? active.value : (centreValue ?? String(slices.length))}
          </p>
          <p className="mt-1 max-w-[110px] text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            {active ? active.label : (centreLabel ?? "Categories")}
          </p>
        </div>
      </div>

      {legend ? (
        <ul className="min-w-[150px] flex-1 space-y-1.5">
          {slices.map((slice, i) => (
            <li
              key={`${slice.label}-legend-${i}`}
              className={cn(
                "flex items-center justify-between gap-3 rounded-lg px-2 py-1 text-sm transition-colors",
                hover === i && "bg-muted",
              )}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
            >
              <span className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ background: slice.colour, boxShadow: `0 0 0 3px ${slice.colour}22` }}
                />
                <span className="truncate text-muted-foreground">{slice.label}</span>
              </span>
              <span className="shrink-0 font-medium tabular-nums">
                {slice.value}
                <span className="ml-1 text-xs text-muted-foreground">
                  {Math.round((slice.value / total) * 100)}%
                </span>
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function polar(cx: number, cy: number, r: number, angleDeg: number): [number, number] {
  const rad = (angleDeg * Math.PI) / 180;
  return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
}
