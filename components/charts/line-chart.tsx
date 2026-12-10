"use client";

import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import { C } from "./palette";

export interface LineSeries {
  label: string;
  colour?: string;
  points: (number | null)[];
  dashed?: boolean;
}

/**
 * Multi-series line/area chart used for performance tracking and predictive
 * analytics. Lines draw themselves in (stroke-dashoffset), points pop, and the
 * hovered index shows a vertical guide plus values.
 */
export function LineChart({
  labels,
  series,
  height = 240,
  min = 0,
  max = 100,
  suffix = "",
  className,
  showArea = true,
  yTicks = 4,
}: {
  labels: string[];
  series: LineSeries[];
  height?: number;
  min?: number;
  max?: number;
  suffix?: string;
  className?: string;
  showArea?: boolean;
  yTicks?: number;
}) {
  const uid = useId().replace(/[:]/g, "");
  const [hover, setHover] = useState<number | null>(null);

  const width = 640;
  // right padding leaves room for the final tick label, bottom for the label band
  const padding = { top: 16, right: 26, bottom: 30, left: 34 };
  const innerW = width - padding.left - padding.right;
  const innerH = height - padding.top - padding.bottom;

  const stepX = labels.length > 1 ? innerW / (labels.length - 1) : 0;
  const allValues = series.flatMap((s) => s.points).filter((v): v is number => v !== null);
  const lo = Math.min(min, ...(allValues.length ? allValues : [min]));
  const hi = Math.max(max, ...(allValues.length ? allValues : [max]));
  const range = hi - lo || 1;

  const x = (i: number) => padding.left + i * stepX;
  const y = (v: number) => padding.top + innerH - ((v - lo) / range) * innerH;

  const ticks = Array.from({ length: yTicks + 1 }, (_, i) => lo + (range / yTicks) * i);

  return (
    <div className={cn("w-full", className)}>
      <div className="mb-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
        {series.map((s, i) => (
          <span key={s.label} className="inline-flex items-center gap-1.5">
            <span
              className="h-2 w-4 rounded-full"
              style={{
                background: s.colour ?? [C.blue, C.emerald, C.violet][i % 3],
                opacity: s.dashed ? 0.55 : 1,
              }}
            />
            {s.label}
          </span>
        ))}
      </div>

      <div className="relative">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full"
          role="img"
          aria-label={`${series.map((s) => s.label).join(" and ")} across ${labels.join(", ")}`}
          onMouseLeave={() => setHover(null)}
        >
          <defs>
            {series.map((s, i) => {
              const colour = s.colour ?? [C.blue, C.emerald, C.violet][i % 3];
              return (
                <linearGradient key={`${uid}-area-${i}`} id={`${uid}-area-${i}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={colour} stopOpacity="0.32" />
                  <stop offset="100%" stopColor={colour} stopOpacity="0.02" />
                </linearGradient>
              );
            })}
          </defs>

          {/* Y grid */}
          {ticks.map((t) => (
            <g key={t}>
              <line
                x1={padding.left}
                x2={width - padding.right}
                y1={y(t)}
                y2={y(t)}
                stroke="currentColor"
                strokeOpacity="0.1"
                strokeDasharray="3 4"
              />
              <text
                x={padding.left - 8}
                y={y(t) + 4}
                textAnchor="end"
                className="fill-muted-foreground"
                style={{ fontSize: 12 }}
              >
                {Math.round(t)}
              </text>
            </g>
          ))}

          {/* X labels — first/last anchored inward so nothing is clipped */}
          {labels.map((label, i) => (
            <text
              key={`${label}-${i}`}
              x={x(i)}
              y={height - 9}
              textAnchor={i === 0 ? "start" : i === labels.length - 1 ? "end" : "middle"}
              className="fill-muted-foreground"
              style={{ fontSize: 12 }}
            >
              {label}
            </text>
          ))}

          {/* Hover guide */}
          {hover !== null ? (
            <line
              x1={x(hover)}
              x2={x(hover)}
              y1={padding.top}
              y2={padding.top + innerH}
              stroke="currentColor"
              strokeOpacity="0.25"
              strokeWidth="1"
            />
          ) : null}

          {series.map((s, si) => {
            const colour = s.colour ?? [C.blue, C.emerald, C.violet][si % 3];
            const pts = s.points.map((v, i) => (v === null ? null : { x: x(i), y: y(v), v }));

            // Build path, breaking on nulls.
            let path = "";
            let started = false;
            pts.forEach((p, i) => {
              if (!p) {
                started = false;
                return;
              }
              path += `${started ? "L" : "M"} ${p.x} ${p.y} `;
              if (!started) path += "";
              started = true;
              void i;
            });

            const firstIdx = pts.findIndex((p) => p !== null);
            const lastIdx = pts.length - 1 - [...pts].reverse().findIndex((p) => p !== null);
            const areaPath =
              firstIdx >= 0 && lastIdx >= firstIdx
                ? `${path} L ${x(lastIdx)} ${padding.top + innerH} L ${x(firstIdx)} ${padding.top + innerH} Z`
                : "";

            return (
              <g key={s.label}>
                {showArea && !s.dashed && areaPath ? (
                  <path d={areaPath} fill={`url(#${uid}-area-${si})`} className="animate-fade-in" />
                ) : null}
                <path
                  d={path}
                  fill="none"
                  stroke={colour}
                  strokeWidth={s.dashed ? 2 : 2.6}
                  strokeDasharray={s.dashed ? "6 5" : undefined}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={
                    s.dashed
                      ? { opacity: 0.85 }
                      : {
                          strokeDasharray: 1400,
                          strokeDashoffset: 1400,
                          animation: `em-draw 1.5s cubic-bezier(.22,1,.36,1) forwards`,
                          animationDelay: `${si * 160}ms`,
                        }
                  }
                />
                {pts.map((p, i) =>
                  p ? (
                    <circle
                      key={`${s.label}-pt-${i}`}
                      cx={p.x}
                      cy={p.y}
                      r={hover === i ? 5 : 3.4}
                      fill="var(--card)"
                      stroke={colour}
                      strokeWidth="2.4"
                      style={{
                        animation: `em-pop .5s ease both`,
                        animationDelay: `${600 + i * 70}ms`,
                        transition: "r .15s ease",
                      }}
                    />
                  ) : null,
                )}
              </g>
            );
          })}
        </svg>

        {hover !== null ? (
          /*
           * The tooltip brings its own colours. It used to rely on `bg-card` +
           * inherited text, which on the dark analytics band meant a white card
           * (light theme's `--card`) under white text. slate-900 with slate-50
           * text is 17:1 and needs no help from the surrounding section.
           */
          <div
            aria-hidden
            className="pointer-events-none absolute top-2 z-20 min-w-[9rem] rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs shadow-xl animate-fade-in"
            style={{
              left: `${(x(hover) / width) * 100}%`,
              transform: "translateX(-50%)",
              color: "#f8fafc",
            }}
          >
            <p className="mb-1 font-semibold text-slate-50">{labels[hover]}</p>
            {series.map((s) => (
              <p
                key={s.label}
                className="flex items-center gap-1.5 whitespace-nowrap text-slate-200"
              >
                <span
                  aria-hidden
                  className="h-2 w-2 rounded-full ring-1 ring-white/30"
                  style={{ background: s.colour ?? C.blue }}
                />
                {s.label}:{""}
                <span className="font-semibold tabular-nums text-white">
                  {s.points[hover] === null ? "—" : `${s.points[hover]!.toFixed(1)}${suffix}`}
                </span>
              </p>
            ))}
          </div>
        ) : null}

        {/* Invisible hover bands */}
        <div
          className="absolute inset-0 flex"
          style={{
            paddingLeft: `${(padding.left / width) * 100}%`,
            paddingRight: `${(padding.right / width) * 100}%`,
          }}
        >
          {labels.map((label, i) => (
            <button
              key={`band-${label}-${i}`}
              type="button"
              aria-label={`Show ${label}`}
              className="h-full flex-1 cursor-default"
              onMouseEnter={() => setHover(i)}
              onFocus={() => setHover(i)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
