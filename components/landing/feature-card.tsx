import type { ComponentType } from "react";
import { TiltCard } from "@/components/motion/tilt-card";
import { cn } from "@/lib/utils";

export interface Feature {
  title: string;
  body: string;
  icon: ComponentType<{ className?: string }>;
  tone: "blue" | "green" | "amber" | "violet" | "rose" | "cyan";
  span?: "wide" | "normal";
}

const TONES = {
  blue: { grad: "linear-gradient(135deg,#1e3a8a,#2563eb 60%,#60a5fa)", ring: "#2563eb" },
  green: { grad: "linear-gradient(135deg,#047857,#10b981 60%,#6ee7b7)", ring: "#10b981" },
  amber: { grad: "linear-gradient(135deg,#b45309,#f59e0b 55%,#fde68a)", ring: "#f59e0b" },
  violet: { grad: "linear-gradient(135deg,#5b21b6,#7c3aed 60%,#c4b5fd)", ring: "#7c3aed" },
  rose: { grad: "linear-gradient(135deg,#9f1239,#e11d48 60%,#fda4af)", ring: "#e11d48" },
  cyan: { grad: "linear-gradient(135deg,#0e7490,#06b6d4 60%,#a5f3fc)", ring: "#06b6d4" },
} as const;

/** A single feature tile with a gradient icon plate and interactive 3D tilt. */
export function FeatureCard({ feature }: { feature: Feature }) {
  const tone = TONES[feature.tone];
  const Icon = feature.icon;

  return (
    <TiltCard intensity={7} className="h-full">
      <article
        className={cn(
          "group relative flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-soft",
          feature.span === "wide" && "sm:col-span-2",
        )}
      >
        <div
          aria-hidden
          className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full opacity-[0.12] blur-2xl transition-opacity duration-500 group-hover:opacity-25"
          style={{ background: tone.ring }}
        />

        <div className="card-3d-layer">
          <div
            className="mb-4 flex h-11 w-11 items-center justify-center rounded-[10px] text-white shadow-md transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110"
            style={{ backgroundImage: tone.grad, boxShadow: `0 10px 20px -10px ${tone.ring}` }}
          >
            <Icon className="h-5 w-5" />
          </div>
          <h3 className="text-lg font-semibold leading-tight">{feature.title}</h3>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{feature.body}</p>
        </div>

        <span
          aria-hidden
          className="absolute inset-x-0 bottom-0 h-0.5 origin-left scale-x-0 bg-gradient-to-r transition-transform duration-300 group-hover:scale-x-100"
          style={{ backgroundImage: tone.grad }}
        />
      </article>
    </TiltCard>
  );
}
