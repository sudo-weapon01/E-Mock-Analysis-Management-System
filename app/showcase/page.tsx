import type { Metadata } from "next";
import Link from "next/link";
import {
  BarChart3,
  Gauge,
  Trophy,
  GraduationCap,
  Users,
  Percent,
  Layers,
  TrendingUp,
  ArrowRight,
  Palette,
  Wand2,
} from "lucide-react";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { Container } from "@/components/site/section";
import { PageHeader } from "@/components/dashboard/page-header";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { Reveal } from "@/components/motion/reveal";
import { BarChart } from "@/components/charts/bar-chart";
import { DonutChart } from "@/components/charts/donut-chart";
import { LineChart } from "@/components/charts/line-chart";
import { RadialGauge } from "@/components/charts/radial-gauge";
import { Heatmap } from "@/components/charts/heatmap";
import { StackedGradeBar } from "@/components/charts/stacked-bar";
import { gradeColours } from "@/components/charts/palette";
import { Dots, SkeletonBlock, Spinner } from "@/components/ui/loading";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { loadResultsDataset } from "@/lib/data/results-demo";
import { buildClassRows, buildSchoolSummary, resolveAssessment } from "@/lib/data/analytics";

/**
 * Subject names are long ("Religious & Moral Education"); charts only have
 * room for abbreviations, so keep one mapping and pass the full name as the
 * tooltip everywhere.
 */
const SUBJECT_ABBREVIATIONS: Record<string, string> = {
  "English Language": "Eng",
  Mathematics: "Maths",
  "Integrated Science": "Sci",
  "Social Studies": "Soc",
  "Religious & Moral Education": "RME",
  "Ghanaian Language": "Gh. Lang",
  ICT: "ICT",
  "Creative Arts": "CA",
  "Career Technology": "CTech",
};

function abbreviateSubject(name: string) {
  return SUBJECT_ABBREVIATIONS[name] ?? (name.length > 8 ? `${name.slice(0, 7)}…` : name);
}

export const metadata: Metadata = {
  title: "Design & motion showcase",
  description:
    "Every colour, 3D surface, chart and loading animation in the E-Mock Analysis system, rendered on demo data.",
};

/**
 * Public design showcase. This page needs no session and writes nothing — it
 * exists so the visual system (palette, depth, motion, charts) can be reviewed
 * before a school is connected to a live Supabase project.
 */
export default function ShowcasePage() {
  const dataset = loadResultsDataset();
  const assessment = resolveAssessment(dataset)!;
  const summary = buildSchoolSummary(dataset, assessment.id);
  const classRows = buildClassRows(dataset, dataset.classes[0].id, assessment.id);
  const firstSubject = dataset.subjects[0];
  const subjectDist = dataset.subjects.map((subject) => {
    const counts: Record<number, number> = {};
    for (const score of dataset.scores) {
      if (score.assessmentId !== assessment.id || score.subjectId !== subject.id) continue;
      if (score.total === null) continue;
      const band = [...Array(9)].map((_, i) => i + 1).find((g) => {
        const total = score.total as number;
        const bands = [
          [80, 100, 1], [70, 79.99, 2], [65, 69.99, 3], [60, 64.99, 4], [55, 59.99, 5],
          [50, 54.99, 6], [45, 49.99, 7], [40, 44.99, 8], [0, 39.99, 9],
        ] as const;
        return bands.some(([min, max, grade]) => grade === g && total >= min && total <= max);
      });
      if (band) counts[band] = (counts[band] ?? 0) + 1;
    }
    return { label: subject.name, counts };
  });

  return (
    <div className="flex min-h-screen flex-col bg-muted/30">
      <SiteHeader />

      <main className="flex-1">
        <Container className="space-y-6 py-10 sm:py-12">
        {/* Hero */}
        <PageHeader
          title="Colour, depth & motion"
          subtitle="The complete visual system: gradient surfaces, interactive 3D cards, animated charts and every loading state — all rendered on the same demo dataset the modules use."
          icon={<Wand2 className="h-6 w-6" />}
          variant="night"
          badge={<Badge variant="gold">v0.2</Badge>}
          actions={
            <Button size="sm" variant="outline" asChild>
              <Link href="/">Back to site</Link>
            </Button>
          }
        >
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <HeroTile label="Overall performance" value={`${summary.average ?? 0}%`} caption={summary.band.label} />
            <HeroTile label="Cohort pass rate" value={`${summary.passRate ?? 0}%`} caption={`${summary.entries} entries`} />
            <HeroTile label="Classes" value={String(summary.classes)} caption={`${summary.students} students`} />
            <HeroTile label="Subjects" value={String(summary.subjects)} caption={assessment.name} />
          </div>
        </PageHeader>

        {/* KPI cards */}
        <Section
          title="KPI cards"
          note="Pointer-tilted 3D cards, gradient icon plates, count-up numbers and sparklines."
        >
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              label="Total Students"
              value={summary.students}
              numericValue={summary.students}
              icon={Users}
              tone="blue"
              sub={`${summary.classes} classes`}
              spark={[42, 48, 51, 55, 61, 68]}
            />
            <KpiCard
              label="Overall Performance"
              value={`${summary.average ?? 0}%`}
              numericValue={summary.average ?? 0}
              decimals={1}
              suffix="%"
              icon={TrendingUp}
              tone="green"
              sub={summary.band.label}
              trend={{ value: 4 }}
              delay={60}
            />
            <KpiCard
              label="Average Aggregate"
              value={String(summary.classSummaries[0]?.summary.aggregate ?? 0)}
              numericValue={summary.classSummaries[0]?.summary.aggregate ?? 0}
              decimals={1}
              icon={Layers}
              tone="violet"
              sub="Lower is better"
              trend={{ value: -2 }}
              delay={120}
            />
            <KpiCard
              label="Pass Rate"
              value={`${summary.passRate ?? 0}%`}
              numericValue={summary.passRate ?? 0}
              decimals={1}
              suffix="%"
              icon={Percent}
              tone="amber"
              sub="Grades 1–8"
              delay={180}
            />
          </div>
        </Section>

        {/* Charts */}
        <div className="grid gap-4 lg:grid-cols-3">
          <Reveal className="lg:col-span-2">
            <Card className="h-full">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <BarChart3 className="h-4 w-4 text-primary" /> Animated column chart
                </CardTitle>
                <CardDescription>
                  Bars grow from the baseline, gradient fill, glossy cap, 3D shadow and hover
                  tooltips.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <BarChart
                  data={summary.subjectMeans.map((s) => ({
                    label: abbreviateSubject(s.subject.name),
                    fullLabel: s.subject.name,
                    value: s.mean,
                    colour: s.subject.isCore ? "#2563eb" : "#7c3aed",
                    sublabel: s.subject.isCore ? "core" : "elective",
                  }))}
                  primaryLabel="Mean"
                  suffix="%"
                  height={260}
                />
              </CardContent>
            </Card>
          </Reveal>

          <Reveal delay={80}>
            <Card className="h-full">
              <CardHeader>
                <CardTitle className="text-base">Donut / pie</CardTitle>
                <CardDescription>Arc gradients, hover lift, centre total.</CardDescription>
              </CardHeader>
              <CardContent>
                <DonutChart
                  data={[1, 2, 3, 4, 5, 6, 7, 8, 9].map((grade) => ({
                    label: `Grade ${grade}`,
                    value: subjectDist.reduce((a, s) => a + (s.counts[grade] ?? 0), 0),
                    colour: gradeColours[grade],
                  }))}
                  size={190}
                  thickness={26}
                  centreLabel="Grade entries"
                  centreValue={String(summary.entries)}
                  legend={false}
                />
              </CardContent>
            </Card>
          </Reveal>
        </div>

        <div className="grid items-start gap-4 lg:grid-cols-3">
          <Reveal className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Self-drawing line chart</CardTitle>
                <CardDescription>
                  Paths draw in with stroke-dashoffset; area fills and points pop.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <LineChart
                  labels={dataset.assessments.map((a) => a.name.replace("End of Term Examination", "End of Term"))}
                  series={[
                    {
                      label: "Cohort average",
                      points: dataset.assessments.map((a) => buildSchoolSummary(dataset, a.id).average),
                      colour: "#2563eb",
                    },
                    {
                      label: "Target",
                      points: dataset.assessments.map(() => 65),
                      colour: "#94a3b8",
                      dashed: true,
                    },
                  ]}
                  min={30}
                  max={100}
                  suffix="%"
                  height={250}
                />
              </CardContent>
            </Card>
          </Reveal>

          <Reveal delay={80}>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Radial gauges</CardTitle>
                <CardDescription>
                  Gradient arc, glowing tip, value and label centred inside the ring.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap items-center justify-center gap-6">
                  <RadialGauge
                    value={summary.passRate}
                    label="pass rate"
                    caption={`Grades 1–8 · ${summary.passRate ?? 0}% of ${summary.entries} entries`}
                    size={132}
                  />
                  <RadialGauge
                    value={summary.average}
                    label="average"
                    caption={`School mean across ${summary.subjects} subjects`}
                    size={132}
                    colour="#059669"
                    colourTo="#6ee7b7"
                  />
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  One shared <code className="rounded bg-muted px-1 py-0.5">RadialGauge</code> renders
                  every ring in the product — the landing page’s cohort projection, the dashboard
                  KPIs and this page — so the arc, the label and the caption can never drift apart.
                </p>
              </CardContent>
            </Card>
          </Reveal>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Reveal>
            <Card className="h-full">
              <CardHeader>
                <CardTitle className="text-base">Grade spread (100% stacked)</CardTitle>
                <CardDescription>Segments fade in per row; hover isolates a grade.</CardDescription>
              </CardHeader>
              <CardContent>
                <StackedGradeBar rows={subjectDist.slice(0, 6)} />
              </CardContent>
            </Card>
          </Reveal>

          <Reveal delay={80}>
            <Card className="h-full">
              <CardHeader>
                <CardTitle className="text-base">Performance heat matrix</CardTitle>
                <CardDescription>
                  Colour + intensity encode each student’s mark; hover any cell for the exact
                  figure. Abbreviated headers carry the full subject name.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Heatmap
                  columns={dataset.subjects.map((s) => ({
                    label: s.name,
                    short: abbreviateSubject(s.name),
                  }))}
                  rows={classRows.slice(0, 8).map((r) => ({
                    label: r.student.fullName,
                    sublabel: r.student.code,
                    cells: dataset.subjects.map((s) => r.totals[s.id]),
                  }))}
                  compact
                />
              </CardContent>
            </Card>
          </Reveal>
        </div>

        {/* Page header variants */}
        <Section title="Header variants" note="Six gradients, blueprint grid, floating glow orbs.">
          <div className="grid gap-3 md:grid-cols-3">
            {(["brand", "gold", "mint", "sunset", "aurora", "night"] as const).map((variant) => (
              <div key={variant} className="relative h-24 overflow-hidden rounded-2xl p-4 shadow-soft">
                <div
                  className="absolute inset-0"
                  style={{
                    backgroundImage: {
                      brand: "var(--grad-brand)",
                      gold: "var(--grad-gold)",
                      mint: "var(--grad-mint)",
                      sunset: "var(--grad-sunset)",
                      aurora: "var(--grad-aurora)",
                      night: "var(--grad-night)",
                    }[variant],
                  }}
                />
                <div className="grid-bg absolute inset-0 opacity-40" />
                <div className="absolute -right-6 -top-8 h-20 w-20 rounded-full bg-white/15 blur-xl animate-float-slow" />
                <p
                  className={`relative text-sm font-bold capitalize ${
                    variant === "gold" ? "text-slate-900" : "text-white"
                  }`}
                >
                  {variant}
                </p>
                <p
                  className={`relative text-xs ${
                    variant === "gold" ? "text-slate-700" : "text-on-dark-muted"
                  }`}
                >
                  Page header gradient
                </p>
              </div>
            ))}
          </div>
        </Section>

        {/* Grade palette */}
        <Section title="Grade palette" note="Ghana 1–9 scale — shared by badges, charts and report cards.">
          <div className="flex flex-wrap gap-2">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((grade) => (
              <div
                key={grade}
                className="flex h-20 w-20 flex-col items-center justify-center rounded-2xl text-white shadow-md transition-transform duration-200 hover:-translate-y-1 hover:rotate-2"
                style={{
                  background: `linear-gradient(145deg, ${gradeColours[grade]}, ${gradeColours[grade]}bb)`,
                }}
              >
                <span className="text-xl font-black">{grade}</span>
                <span className="text-xs opacity-80">
                  {grade <= 3 ? "Distinction" : grade <= 6 ? "Credit" : grade <= 8 ? "Pass" : "Fail"}
                </span>
              </div>
            ))}
          </div>
        </Section>

        {/* Loading states */}
        <Section title="Waiting animations" note="Spinners, bouncing dots and shimmer skeletons.">
          <div className="grid gap-4 sm:grid-cols-3">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Spinner + dots</CardTitle>
              </CardHeader>
              <CardContent className="flex items-center gap-4 text-primary">
                <Spinner size={22} />
                <Dots />
                <Badge variant="info" className="gap-1.5">
                  <Spinner size={12} /> Saving
                </Badge>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Shimmer skeleton</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <SkeletonBlock className="h-4 w-3/4" />
                <SkeletonBlock className="h-4 w-1/2" />
                <SkeletonBlock className="h-16 w-full" />
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Scroll reveal</CardTitle>
              </CardHeader>
              <CardContent>
                <Reveal>
                  <div className="rounded-xl border bg-gradient-to-br from-blue-50 to-violet-50 p-3 text-xs dark:from-blue-950/40 dark:to-violet-950/40">
                    This block fades and lifts into place when it enters the viewport.
                  </div>
                </Reveal>
              </CardContent>
            </Card>
          </div>
        </Section>

        <Section title="Module preview" note="Each of these is a live module in the app; this page shows the chart vocabulary.">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { href: "/analysis", label: "Results analysis", icon: BarChart3 },
              { href: "/rankings", label: "Rankings", icon: Trophy },
              { href: "/performance", label: "Teacher performance", icon: Gauge },
              { href: "/report-cards", label: "Report cards", icon: GraduationCap },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="group flex items-center gap-3 rounded-2xl border bg-card p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lift"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary transition-transform group-hover:scale-110">
                  <item.icon className="h-5 w-5" />
                </span>
                <span className="text-sm font-medium">{item.label}</span>
                <ArrowRight className="ml-auto h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
              </Link>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Those routes require a signed-in school account. This showcase renders the same
            components with demo data and no session.
          </p>
        </Section>

        <footer className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-card p-4 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Palette className="h-3.5 w-3.5" /> Palette: deep blue, gold, mint, sunset, aurora, night
          </span>
          <span>Subject: {firstSubject.name} · {classRows.length} students in {dataset.classes[0].name}</span>
        </footer>
        </Container>
      </main>

      <SiteFooter />
    </div>
  );
}

function Section({
  title,
  note,
  children,
}: {
  title: string;
  note: string;
  children: React.ReactNode;
}) {
  return (
    <section className="animate-fade-up space-y-3">
      <div>
        <h2 className="text-lg font-bold">{title}</h2>
        <p className="text-xs text-muted-foreground">{note}</p>
      </div>
      {children}
    </section>
  );
}

function HeroTile({ label, value, caption }: { label: string; value: string; caption: string }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br from-white/15 to-white/5 p-3 backdrop-blur">
      <p className="text-xs font-medium text-on-dark-muted">{label}</p>
      <p className="mt-1 text-xl font-bold tabular-nums text-white">{value}</p>
      <p className="truncate text-xs text-on-dark-muted">{caption}</p>
    </div>
  );
}
