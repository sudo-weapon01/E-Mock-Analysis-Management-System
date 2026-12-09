import type { ComponentType } from "react";
import { TrendingDown, TrendingUp, Minus } from "lucide-react";
import { cn } from "@/lib/utils";
import { TiltCard } from "@/components/motion/tilt-card";
import { CountUp } from "@/components/motion/count-up";

export interface KpiCardProps {
  label: string;
  value: string | number;
  /** Numeric value for the count-up animation (omit for text values). */
  numericValue?: number;
  decimals?: number;
  suffix?: string;
  prefix?: string;
  sub?: string;
  icon: ComponentType<{ className?: string }>;
  tone?: "blue" | "green" | "amber" | "violet" | "rose" | "cyan" | "slate";
  trend?: { value: number; label?: string };
  spark?: number[];
  delay?: number;
}

const TONES = {
  blue: {
    grad: "linear-gradient(135deg,#1e3a8a,#2563eb 60%,#60a5fa)",
    soft: "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300",
    ring: "#2563eb",
  },
  green: {
    grad: "linear-gradient(135deg,#047857,#10b981 60%,#6ee7b7)",
    soft: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
    ring: "#10b981",
  },
  amber: {
    grad: "linear-gradient(135deg,#b45309,#f59e0b 55%,#fde68a)",
    soft: "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300",
    ring: "#f59e0b",
  },
  violet: {
    grad: "linear-gradient(135deg,#5b21b6,#7c3aed 60%,#c4b5fd)",
    soft: "bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300",
    ring: "#7c3aed",
  },
  rose: {
    grad: "linear-gradient(135deg,#9f1239,#e11d48 60%,#fda4af)",
    soft: "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300",
    ring: "#e11d48",
  },
  cyan: {
    grad: "linear-gradient(135deg,#0e7490,#06b6d4 60%,#a5f3fc)",
    soft: "bg-cyan-50 text-cyan-700 dark:bg-cyan-950/60 dark:text-cyan-300",
    ring: "#06b6d4",
  },
  slate: {
    grad: "linear-gradient(135deg,#334155,#64748b 60%,#cbd5e1)",
    soft: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
    ring: "#64748b",
  },
} as const;

/**
 * KPI tile with a gradient icon plate, count-up number, optional sparkline and
 * an interactive 3D tilt. The card-3d-layer class lifts the content off the
 * surface when the pointer tilts the card.
 */
export function KpiCard({
  label,
  value,
  numericValue,
  decimals = 0,
  suffix = "",
  prefix = "",
  sub,
  icon: Icon,
  tone = "blue",
  trend,
  spark,
  delay = 0,
}: KpiCardProps) {
  const t = TONES[tone];
  const TrendIcon = trend ? (trend.value > 0 ? TrendingUp : trend.value < 0 ? TrendingDown : Minus) : null;

  return (
    <TiltCard intensity={6} className="animate-fade-up" >
      <div
        className="group relative h-full overflow-hidden rounded-2xl border bg-card p-5 shadow-soft transition-shadow"
        style={{ animationDelay: `${delay}ms` }}
      >
        {/* Soft coloured wash */}
        <div
          aria-hidden
          className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full opacity-[0.13] blur-2xl transition-opacity duration-500 group-hover:opacity-25"
          style={{ background: t.ring }}
        />

        <div className="card-3d-layer relative flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {label}
            </p>
            <p className="mt-1.5 text-2xl font-bold tabular-nums leading-none">
              {numericValue !== undefined ? (
                <CountUp
                  value={numericValue}
                  decimals={decimals}
                  prefix={prefix}
                  suffix={suffix}
                />
              ) : (
                value
              )}
            </p>
            {sub ? <p className="mt-1.5 truncate text-xs text-muted-foreground">{sub}</p> : null}
          </div>

          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white shadow-md transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3"
            style={{ backgroundImage: t.grad, boxShadow: `0 8px 18px -8px ${t.ring}` }}
          >
            <Icon className="h-5 w-5" />
          </div>
        </div>

        <div className="relative mt-3 flex items-end justify-between gap-2">
          {trend && TrendIcon ? (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[11px] font-semibold",
                trend.value > 0
                  ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                  : trend.value < 0
                    ? "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300"
                    : "bg-muted text-muted-foreground",
              )}
            >
              <TrendIcon className="h-3 w-3" />
              {trend.value > 0 ? "+" : ""}
              {trend.value}%
              {trend.label ? <span className="font-normal opacity-70">{trend.label}</span> : null}
            </span>
          ) : (
            <span />
          )}

          {spark && spark.length > 1 ? <Sparkline values={spark} colour={t.ring} /> : null}
        </div>
      </div>
    </TiltCard>
  );
}

/** Tiny inline sparkline (no axes, no labels). */
function Sparkline({ values, colour }: { values: number[]; colour: string }) {
  const width = 72;
  const height = 24;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const step = width / (values.length - 1);

  const points = values.map((v, i) => `${i * step},${height - ((v - min) / span) * (height - 4) - 2}`);
  return (
    <svg width={width} height={height} className="shrink-0 overflow-visible" aria-hidden>
      <polyline
        points={points.join(" ")}
        fill="none"
        stroke={colour}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ strokeDasharray: 200, strokeDashoffset: 200, animation: "em-draw 1.6s ease forwards" }}
      />
      <circle
        cx={(values.length - 1) * step}
        cy={height - ((values[values.length - 1] - min) / span) * (height - 4) - 2}
        r="2.5"
        fill={colour}
        className="animate-pop"
      />
    </svg>
  );
}
