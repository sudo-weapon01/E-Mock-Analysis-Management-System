import { BarChart3, CheckCircle2, Clock3, Target } from "lucide-react";
import { Logo } from "@/components/brand/logo";

const VALUE_BADGES = [
  { icon: CheckCircle2, label: "Accurate Results" },
  { icon: Clock3, label: "Save Time" },
  { icon: BarChart3, label: "Improve Performance" },
  { icon: Target, label: "Easy to Use" },
] as const;

/**
 * Left-hand brand panel for the split-screen auth pages (login, forgot and
 * reset password). Hidden on small screens where the form takes over.
 */
export function BrandPanel() {
  return (
    <aside className="relative hidden overflow-hidden bg-gradient-to-br from-[#1E3A8A] via-[#1D4ED8] to-[#2563EB] p-10 text-white lg:flex lg:flex-col xl:p-14">
      {/* soft decorative shapes — no layout impact */}
      <div
        aria-hidden
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/10 blur-2xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-[#FACC15]/20 blur-3xl"
      />

      <Logo href="/" size="lg" invert />

      <div className="relative mt-auto">
        <h2 className="text-3xl font-bold leading-tight xl:text-4xl">
          Better Analysis…
          <br />
          <span className="text-[#FACC15]">Brighter Future!</span>
        </h2>
        <p className="mt-4 max-w-md text-sm leading-relaxed text-white/80">
          One platform for Mock &amp; SBA score entry, automatic grading, broadsheets, report cards
          and performance analysis — built for Ghanaian JHS schools.
        </p>

        <ul className="mt-8 grid grid-cols-2 gap-3">
          {VALUE_BADGES.map(({ icon: Icon, label }) => (
            <li
              key={label}
              className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-3 py-2.5 text-sm font-medium backdrop-blur-sm"
            >
              <Icon className="h-4 w-4 shrink-0 text-[#FACC15]" aria-hidden />
              {label}
            </li>
          ))}
        </ul>

        {/* Compact dashboard preview */}
        <div className="mt-10 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
          <div className="flex items-center justify-between text-xs text-white/70">
            <span className="font-medium text-white">JHS 2 Mock 1 — Overview</span>
            <span className="rounded-full bg-[#FACC15] px-2 py-0.5 font-semibold text-[#1E3A8A]">
              Term 1
            </span>
          </div>
          <div className="mt-3 flex items-end gap-1.5" aria-hidden>
            {[42, 58, 51, 67, 74, 63, 81, 76, 88, 71, 92, 84].map((height, index) => (
              <div
                key={index}
                style={{ height: `${height}px` }}
                className="w-full rounded-t bg-gradient-to-t from-white/25 to-white/70"
              />
            ))}
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div>
              <p className="text-lg font-bold">84.2%</p>
              <p className="text-[10px] uppercase tracking-wide text-white/60">Average</p>
            </div>
            <div>
              <p className="text-lg font-bold">12</p>
              <p className="text-[10px] uppercase tracking-wide text-white/60">Subjects</p>
            </div>
            <div>
              <p className="text-lg font-bold">#3</p>
              <p className="text-[10px] uppercase tracking-wide text-white/60">Class rank</p>
            </div>
          </div>
        </div>
      </div>

      <p className="relative mt-10 text-xs text-white/60">
        © {new Date().getFullYear()} E-Mock Analysis &amp; Report Card Management System
      </p>
    </aside>
  );
}
