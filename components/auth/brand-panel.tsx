import { BarChart3, CheckCircle2, Clock3, Target, ShieldCheck, Sparkles } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { BarChart } from "@/components/charts/bar-chart";

const VALUE_BADGES = [
  { icon: CheckCircle2, label: "Accurate Results" },
  { icon: Clock3, label: "Save Time" },
  { icon: BarChart3, label: "Improve Performance" },
  { icon: Target, label: "Easy to Use" },
] as const;

/**
 * No invented testimonials: this panel states verifiable facts about the
 * product. Add a real, attributed quote here only with the school's consent.
 */
const SUPPORT = {
  title: "Talk to a human",
  body: "Setup help, training and data import are included with the licence.",
  phone: "024 266 5367",
} as const;

/**
 * Left-hand brand panel for the split-screen auth pages.
 *
 * Layers: aurora gradient → blueprint grid → floating glow orbs → a real chart
 * (the same BarChart component the product uses) so the marketing surface and
 * the app never drift apart. Hidden below `lg` where the form takes over.
 */
export function BrandPanel() {
  return (
    <aside className="aurora-bg relative hidden min-w-0 overflow-hidden p-10 text-white lg:flex lg:flex-col xl:p-14">
      {/* Blueprint grid */}
      <div aria-hidden className="grid-bg absolute inset-0 opacity-25" />

      {/* Floating 3D orbs */}
      <div
        aria-hidden
        className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-gradient-to-br from-white/25 to-transparent blur-2xl animate-float-slow"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-28 -left-24 h-80 w-80 rounded-full bg-gradient-to-tr from-amber-300/25 to-transparent blur-3xl animate-float-slow"
        style={{ animationDelay: "2.5s" }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute right-1/4 top-1/3 h-40 w-40 rounded-full bg-emerald-300/15 blur-2xl animate-float"
        style={{ animationDelay: "1.2s" }}
      />

      <div className="relative animate-fade-up">
        <Logo href="/" size="lg" invert />
      </div>

      <div className="relative mt-auto min-w-0 space-y-8 pt-10">
        <div className="animate-fade-up" style={{ animationDelay: "80ms" }}>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold backdrop-blur">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" aria-hidden />
            Lifetime licence — no renewal
          </span>
          <h2 className="mt-5 text-3xl font-bold leading-tight xl:text-4xl">
            Better analysis,
            <br />
            <span className="text-gradient-gold">brighter future.</span>
          </h2>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-on-dark-muted">
            One platform for Mock &amp; SBA score entry, automatic grading, broadsheets, report cards
            and performance analysis — built for Ghanaian JHS schools.
          </p>
        </div>

        <ul className="grid max-w-md min-w-0 grid-cols-2 gap-2.5" style={{ animationDelay: "160ms" }}>
          {VALUE_BADGES.map(({ icon: Icon, label }, i) => (
            <li
              key={label}
              className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-3 py-2.5 text-sm font-medium backdrop-blur-sm transition-transform duration-300 hover:-translate-y-0.5 hover:bg-white/15 animate-fade-up"
              style={{ animationDelay: `${200 + i * 70}ms` }}
            >
              <Icon className="h-4 w-4 shrink-0 text-amber-300" aria-hidden />
              {label}
            </li>
          ))}
        </ul>

        {/* Live chart card — real component, real animation */}
        <div
          className="max-w-md rounded-2xl border border-white/15 bg-white/[0.07] p-4 backdrop-blur-md animate-fade-up"
          style={{ animationDelay: "380ms" }}
        >
          <div className="flex items-center justify-between text-xs text-on-dark-muted">
            <span className="font-medium text-white">JHS 2 Mock 1 — subject means</span>
            <span className="rounded-full bg-amber-300 px-2 py-0.5 font-semibold text-blue-950">
              Term 1
            </span>
          </div>
          <div className="mt-2 [&_.text-muted-foreground]:text-on-dark-subtle [&_.bg-card]:bg-transparent">
            <BarChart
              data={[
                { label: "Eng", value: 78, colour: "#93c5fd" },
                { label: "Math", value: 71, colour: "#93c5fd" },
                { label: "Sci", value: 75, colour: "#93c5fd" },
                { label: "Soc", value: 82, colour: "#c4b5fd" },
                { label: "RME", value: 86, colour: "#c4b5fd" },
                { label: "ICT", value: 81, colour: "#c4b5fd" },
              ]}
              height={116}
              showGrid={false}
              primaryLabel="Mean"
            />
          </div>
          <div className="mt-2 grid min-w-0 grid-cols-3 gap-2 border-t border-white/10 pt-2 text-center">
            <div>
              <p className="text-base font-bold tabular-nums">84.2%</p>
              <p className="text-xs text-on-dark-muted">Average</p>
            </div>
            <div>
              <p className="text-base font-bold tabular-nums">12</p>
              <p className="text-xs text-on-dark-muted">Subjects</p>
            </div>
            <div>
              <p className="text-base font-bold tabular-nums">#3</p>
              <p className="text-xs text-on-dark-muted">Class rank</p>
            </div>
          </div>
        </div>

        {/* Support facts (no invented testimonial) */}
        <div
          className="flex max-w-md items-start gap-3 rounded-xl border border-white/15 bg-white/5 p-4 backdrop-blur-sm"
          style={{ animationDelay: "460ms" }}
        >
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-200" aria-hidden />
          <div className="text-sm text-on-dark-muted">
            <p className="font-semibold text-white">{SUPPORT.title}</p>
            <p className="mt-0.5 leading-relaxed">{SUPPORT.body}</p>
            <p className="mt-1 font-semibold text-amber-200">{SUPPORT.phone}</p>
          </div>
        </div>
      </div>

      <p className="relative mt-8 text-xs text-on-dark-subtle">
        © {new Date().getFullYear()} E-Mock Analysis &amp; Report Card Management System
      </p>
    </aside>
  );
}
