"use client";

import { Users, Trophy, BarChart3, TrendingUp, CheckCircle2, Sparkles } from "lucide-react";
import { TiltCard } from "@/components/motion/tilt-card";
import { BarChart } from "@/components/charts/bar-chart";
import { DonutChart } from "@/components/charts/donut-chart";
import { gradeColours } from "@/components/charts/palette";

/**
 * The hero's centrepiece: a live, interactive 3D dashboard preview.
 *
 * It is built from the *real* chart components the app uses (BarChart,
 * DonutChart) rather than a screenshot, so the marketing page and the product
 * can never drift apart — and the pointer tilt shows the depth in motion.
 */
export function HeroPreview() {
  const subjects = [
    { label: "English", value: 78.4, colour: "#2563eb" },
    { label: "Maths", value: 71.2, colour: "#2563eb" },
    { label: "Science", value: 74.9, colour: "#2563eb" },
    { label: "Social", value: 82.1, colour: "#7c3aed" },
    { label: "RME", value: 86.3, colour: "#7c3aed" },
  ];

  const grades = [
    { label: "Grade 1", value: 14, colour: gradeColours[1] },
    { label: "Grade 2", value: 22, colour: gradeColours[2] },
    { label: "Grade 3", value: 31, colour: gradeColours[3] },
    { label: "Grade 4", value: 26, colour: gradeColours[5] },
    { label: "Grade 5", value: 18, colour: gradeColours[6] },
    { label: "Grade 6+", value: 12, colour: gradeColours[8] },
  ];
  const gradeTotal = grades.reduce((sum, grade) => sum + grade.value, 0);

  return (
    <div className="relative mx-auto w-full max-w-3xl">
      {/* Ambient glow behind the card */}
      <div
        aria-hidden
        className="absolute inset-x-8 -top-6 bottom-0 rounded-[2.5rem] bg-gradient-to-r from-blue-500/40 via-violet-500/30 to-emerald-400/30 blur-3xl"
      />

      <TiltCard intensity={5} className="relative">
        <div className="overflow-hidden rounded-[1.75rem] border border-border bg-card shadow-2xl">
          {/* Fake window chrome */}
          <div className="flex items-center gap-2 border-b border-border bg-gradient-to-r from-slate-900 to-blue-900 px-4 py-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-400/90" aria-hidden />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400/90" aria-hidden />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/90" aria-hidden />
            <p className="ml-2 truncate text-xs font-medium text-on-dark">
              E-Mock Analysis — JHS 2 Mock 1 · Term 1
            </p>
            <span className="ml-auto hidden items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-xs font-semibold text-white sm:inline-flex">
              <Sparkles className="h-3 w-3" aria-hidden /> Live
            </span>
          </div>

          <div className="space-y-3 p-3 sm:p-4">
            {/* Mini KPI row */}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                { label: "Students", value: "1,250", icon: Users, tone: "from-blue-600 to-blue-400" },
                { label: "Classes", value: "24", icon: Trophy, tone: "from-emerald-600 to-emerald-400" },
                { label: "Subjects", value: "12", icon: BarChart3, tone: "from-amber-500 to-amber-300" },
                { label: "Average", value: "78.4%", icon: TrendingUp, tone: "from-violet-600 to-violet-400" },
              ].map((kpi, i) => (
                <div
                  key={kpi.label}
                  className="rounded-xl border border-border bg-card p-2.5"
                  style={{
                    animation: "em-fade-up .6s cubic-bezier(.22,1,.36,1) both",
                    animationDelay: `${i * 90}ms`,
                  }}
                >
                  <div
                    className={`mb-1.5 inline-flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-br ${kpi.tone} text-white`}
                  >
                    <kpi.icon className="h-3 w-3" aria-hidden />
                  </div>
                  <p className="text-caption font-medium text-muted-foreground">{kpi.label}</p>
                  <p className="text-sm font-bold tabular-nums leading-tight">{kpi.value}</p>
                </div>
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-[1.6fr_1fr]">
              <div className="rounded-xl border border-border bg-card p-3">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Performance analysis
                </p>
                <BarChart
                  data={subjects}
                  max={100}
                  height={124}
                  suffix="%"
                  primaryLabel="Mean"
                  showGrid
                  showValues
                />
              </div>
              <div className="rounded-xl border border-border bg-card p-3">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Grade spread
                </p>
                <DonutChart
                  data={grades}
                  size={104}
                  thickness={15}
                  centreLabel="Entries"
                  centreValue={String(gradeTotal)}
                  legend={false}
                />
                {/* Legend fills the spare half of the card and states the count */}
                <ul className="mt-2 grid grid-cols-2 gap-x-2 gap-y-1">
                  {grades.map((grade) => (
                    <li
                      key={grade.label}
                      className="flex items-center gap-1.5 text-caption text-muted-foreground"
                    >
                      <span
                        aria-hidden
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ background: grade.colour }}
                      />
                      <span className="truncate">{grade.label}</span>
                      <span className="ml-auto font-semibold tabular-nums text-foreground">
                        {grade.value}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </TiltCard>

      {/*
        Status chips: pinned *above* the mockup (bottom-full), never over it.
        They used to float over the STUDENTS value and the grade-spread border;
        sitting in the hero's top margin means they cannot cover any text at any
        width, and they stay hidden on phones.
      */}
      <div className="pointer-events-none absolute inset-x-0 bottom-full mb-3 hidden items-end justify-between gap-3 md:flex">
        <div className="flex items-center gap-1.5 rounded-[10px] border border-emerald-500/40 bg-card px-3 py-1.5 text-xs font-semibold shadow-soft animate-float">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden />
          Results computed
        </div>
        <div
          className="flex items-center gap-1.5 rounded-[10px] border border-amber-500/40 bg-card px-3 py-1.5 text-xs font-semibold shadow-soft animate-float"
          style={{ animationDelay: "1.4s" }}
        >
          <Trophy className="h-4 w-4 text-amber-500" aria-hidden />
          Positions ranked
        </div>
      </div>
    </div>
  );
}
