import { Suspense } from "react";
import Link from "next/link";
import {
  BarChart3,
  GraduationCap,
  TrendingUp,
  Users,
  AlertTriangle,
  Award,
  Layers,
  Percent,
} from "lucide-react";
import { requireSession } from "@/lib/auth/guards";
import { loadResultsDataset } from "@/lib/data/results";
import {
  buildClassRows,
  buildClassSummary,
  buildSubjectSummaries,
  resolveAssessment,
  resolveClass,
} from "@/lib/data/analytics";
import { performanceBand } from "@/lib/computation/engine";
import { PageHeader } from "@/components/dashboard/page-header";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { FilterPills } from "@/components/dashboard/filter-pills";
import { ExportCsvButton } from "@/components/dashboard/export-actions";
import { Reveal } from "@/components/motion/reveal";
import { BarChart, type BarDatum } from "@/components/charts/bar-chart";
import { DonutChart } from "@/components/charts/donut-chart";
import { RadialGauge } from "@/components/charts/radial-gauge";
import { StackedGradeBar } from "@/components/charts/stacked-grade-bar";
import { Heatmap } from "@/components/charts/heatmap";
import { gradeColours } from "@/components/charts/palette";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SkeletonBlock } from "@/components/ui/loading";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Results & Grades Analysis" };

const TABS = [
  { key: "overview", label: "Overview" },
  { key: "subjects", label: "Subject analysis" },
  { key: "grades", label: "Grades analysis" },
  { key: "matrix", label: "Performance matrix" },
] as const;

export default async function AnalysisPage({
  searchParams,
}: {
  searchParams: Promise<{ class?: string; assessment?: string; tab?: string }>;
}) {
  const params = await searchParams;
  await requireSession();

  return (
    <div className="space-y-5">
      <Suspense fallback={<AnalysisSkeleton />}>
        <AnalysisContent
          classId={params.class}
          assessmentId={params.assessment}
          tab={params.tab ?? "overview"}
        />
      </Suspense>
    </div>
  );
}

async function AnalysisContent({
  classId,
  assessmentId,
  tab,
}: {
  classId?: string;
  assessmentId?: string;
  tab: string;
}) {
  const dataset = await loadResultsDataset();
  const assessment = resolveAssessment(dataset, assessmentId);
  const cls = resolveClass(dataset, classId);

  if (!assessment || !cls) {
    return (
      <Card>
        <CardContent className="py-16 text-center text-sm text-muted-foreground">
          No assessments or classes yet. Create a class and an assessment in Settings to begin
          analysis.
        </CardContent>
      </Card>
    );
  }

  const rows = buildClassRows(dataset, cls.id, assessment.id);
  const summary = buildClassSummary(rows, cls.name);
  const subjectSummaries = buildSubjectSummaries(dataset, cls.id, assessment.id);

  const performanceData: BarDatum[] = subjectSummaries.map((s) => ({
    label: s.shortName,
    value: s.mean,
    colour: s.isCore ? "#2563eb" : "#7c3aed",
    sublabel: s.isCore ? "Core" : "Elective",
  }));

  const gradeSlices = [1, 2, 3, 4, 5, 6, 7, 8, 9]
    .map((grade) => ({
      label: `Grade ${grade}`,
      value: rows.reduce(
        (sum, r) => sum + Object.values(r.graded).filter((g) => g === grade).length,
        0,
      ),
      colour: gradeColours[grade],
    }))
    .filter((s) => s.value > 0);

  const bandCounts = rows.reduce(
    (acc, row) => {
      const band = performanceBand(row.average);
      acc[band.label] = (acc[band.label] ?? 0) + 1;
      return acc;
    },
    {} as Record<string, number>,
  );

  const bandSlices = Object.entries(bandCounts).map(([label, value], i) => ({
    label,
    value,
    colour: ["#059669", "#10b981", "#eab308", "#f97316", "#ef4444", "#94a3b8"][i % 6],
  }));

  const classOptions = dataset.classes.map((c) => ({ value: c.id, label: c.name }));
  const assessmentOptions = dataset.assessments.map((a) => ({ value: a.id, label: a.name }));

  // CSV export of the full analysis
  const csvRows: (string | number | null)[][] = [
    ["Subject", "Core?", "Teacher", "Entered", "Mean", "Median", "SD", "Highest", "Lowest", "Pass %", "Boys mean", "Girls mean"],
    ...subjectSummaries.map((s) => [
      s.name,
      s.isCore ? "Core" : "Elective",
      s.teacherName ?? "—",
      s.entered,
      s.mean,
      s.median,
      s.sd,
      s.highest,
      s.lowest,
      s.passRate,
      s.boysMean,
      s.girlsMean,
    ]),
    [],
    ["Student", "Class", "Aggregate", "Average", "Position", ...dataset.subjects.map((s) => s.name)],
    ...rows.map((r) => [
      r.student.fullName,
      r.student.className ?? cls.name,
      r.aggregate,
      r.average,
      r.position,
      ...dataset.subjects.map((s) => r.totals[s.id] ?? "—"),
    ]),
  ];

  const tabs = TABS.map((t) => ({ ...t, value: t.key }));

  return (
    <>
      <PageHeader
        title="Results & Grades Analysis"
        subtitle={`Per-class and per-subject statistics for ${cls.name} — ${assessment.name}. Entered scores compute automatically; no manual tallying.`}
        icon={<BarChart3 className="h-6 w-6" />}
        variant="brand"
        badge={
          dataset.source === "demo" ? (
            <Badge variant="gold" className="gap-1">
              Demo data
            </Badge>
          ) : (
            <Badge variant="success">Live data</Badge>
          )
        }
        actions={
          <ExportCsvButton
            rows={csvRows}
            filename={`analysis-${cls.name.replace(/\s+/g, "-")}-${assessment.name.replace(/\s+/g, "-")}.csv`}
          />
        }
      >
        <div className="space-y-2.5">
          <FilterPills
            param="class"
            label="Class"
            options={classOptions}
            current={cls.id}
            size="sm"
          />
          <div className="flex flex-wrap items-center gap-2">
            <FilterPills
              param="assessment"
              label="Assessment"
              options={assessmentOptions}
              current={assessment.id}
              size="sm"
            />
            <FilterPills param="tab" options={tabs} current={tab} size="sm" className="ml-auto" />
          </div>
        </div>
      </PageHeader>

      {/* KPI row */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Students in class"
          value={summary.cohortSize}
          numericValue={summary.cohortSize}
          icon={Users}
          tone="blue"
          sub={`${summary.entered} with recorded results`}
          delay={0}
        />
        <KpiCard
          label="Class average"
          value={summary.average ?? "—"}
          numericValue={summary.average ?? 0}
          decimals={1}
          suffix="%"
          icon={TrendingUp}
          tone="green"
          sub={summary.band.label}
          delay={60}
        />
        <KpiCard
          label="Average aggregate"
          value={summary.aggregate ?? "—"}
          numericValue={summary.aggregate ?? 0}
          decimals={1}
          icon={Layers}
          tone="violet"
          sub="Lower is better (best 6)"
          delay={120}
        />
        <KpiCard
          label="Subject pass rate"
          value={`${summary.passRate ?? 0}%`}
          numericValue={summary.passRate ?? 0}
          decimals={1}
          suffix="%"
          icon={Percent}
          tone="amber"
          sub={`${summary.failures} failing entries`}
          delay={180}
        />
      </div>

      {tab === "overview" ? (
        <div className="grid gap-4 lg:grid-cols-3">
          <Reveal className="lg:col-span-2">
            <Card className="h-full overflow-hidden">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <BarChart3 className="h-4 w-4 text-primary" />
                  Performance analysis — subject means
                </CardTitle>
                <CardDescription>
                  Average score per subject for {cls.name}. Blue = core, violet = elective.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <BarChart
                  data={performanceData}
                  primaryLabel="Class mean"
                  suffix="%"
                  height={280}
                />
              </CardContent>
            </Card>
          </Reveal>

          <Reveal delay={80}>
            <div className="grid h-full gap-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">Grade spread</CardTitle>
                  <CardDescription>All subjects, {cls.name}</CardDescription>
                </CardHeader>
                <CardContent>
                  <DonutChart
                    data={gradeSlices}
                    size={168}
                    thickness={24}
                    centreLabel="Grade entries"
                    centreValue={String(gradeSlices.reduce((a, s) => a + s.value, 0))}
                    legend={false}
                  />
                  <div className="mt-3 grid grid-cols-3 gap-1 text-[10px] text-muted-foreground">
                    {gradeSlices.slice(0, 6).map((s) => (
                      <span key={s.label} className="flex items-center gap-1">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ background: s.colour }}
                        />
                        {s.label.replace("Grade ", "G")} · {s.value}
                      </span>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">Attainment bands</CardTitle>
                </CardHeader>
                <CardContent>
                  <DonutChart
                    data={bandSlices}
                    size={140}
                    thickness={22}
                    centreLabel="Students"
                    centreValue={String(rows.length)}
                    legend
                  />
                </CardContent>
              </Card>
            </div>
          </Reveal>

          <Reveal delay={120} className="lg:col-span-3">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Top performers</CardTitle>
                <CardDescription>
                  Ranked by aggregate, then average. Ties share a position.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                  {rows.slice(0, 5).map((row, index) => (
                    <div
                      key={row.student.id}
                      className="group relative overflow-hidden rounded-2xl border bg-card p-4 transition-transform duration-200 hover:-translate-y-1 hover:shadow-lift"
                      style={{ animation: "em-flip-in .6s cubic-bezier(.22,1,.36,1) both", animationDelay: `${index * 70}ms` }}
                    >
                      <div
                        aria-hidden
                        className="absolute -right-6 -top-6 h-16 w-16 rounded-full bg-accent/20 blur-xl transition-transform group-hover:scale-125"
                      />
                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            "flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-white",
                            index === 0
                              ? "bg-gradient-to-br from-amber-400 to-amber-600"
                              : index === 1
                                ? "bg-gradient-to-br from-slate-300 to-slate-500"
                                : index === 2
                                  ? "bg-gradient-to-br from-orange-400 to-orange-700"
                                  : "bg-slate-400",
                          )}
                        >
                          {row.position ?? index + 1}
                        </span>
                        {index === 0 ? <Award className="h-4 w-4 text-amber-500 animate-bob" /> : null}
                      </div>
                      <p className="mt-2 truncate text-sm font-semibold" title={row.student.fullName}>
                        {row.student.fullName}
                      </p>
                      <p className="text-xs text-muted-foreground">{row.student.code}</p>
                      <div className="mt-2 flex items-baseline gap-1">
                        <span className="text-lg font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                          {row.average?.toFixed(1) ?? "—"}
                        </span>
                        <span className="text-[10px] text-muted-foreground">avg</span>
                      </div>
                      <p className="text-[10px] text-muted-foreground">
                        Aggregate {row.aggregate ?? "—"} · {row.failures} fail
                      </p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </Reveal>
        </div>
      ) : null}

      {tab === "subjects" ? (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {subjectSummaries.slice(0, 4).map((s, i) => (
              <Reveal key={s.subjectId} delay={i * 60}>
                <Card className="h-full">
                  <CardContent className="flex flex-col items-center gap-2 pt-5">
                    <RadialGauge
                      value={s.passRate}
                      label="pass rate"
                      caption={`${s.entered} entered`}
                      colour={s.passRate && s.passRate >= 70 ? "#059669" : "#f59e0b"}
                      colourTo={s.passRate && s.passRate >= 70 ? "#6ee7b7" : "#fde68a"}
                      size={124}
                    />
                    <p className="text-center text-xs font-semibold leading-tight">{s.name}</p>
                  </CardContent>
                </Card>
              </Reveal>
            ))}
          </div>

          <Reveal>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Subject performance detail</CardTitle>
                <CardDescription>
                  Mean, spread, gender gap and pass rate for every subject in {cls.name}.
                </CardDescription>
              </CardHeader>
              <CardContent className="overflow-x-auto">
                <table className="w-full min-w-[860px] text-sm">
                  <thead>
                    <tr className="border-b text-left text-xs uppercase tracking-wide text-muted-foreground">
                      <th className="py-2 pr-3 font-medium">Subject</th>
                      <th className="px-2 py-2 text-right font-medium">Entered</th>
                      <th className="px-2 py-2 text-right font-medium">Mean</th>
                      <th className="px-2 py-2 text-right font-medium">Median</th>
                      <th className="px-2 py-2 text-right font-medium">SD</th>
                      <th className="px-2 py-2 text-right font-medium">High</th>
                      <th className="px-2 py-2 text-right font-medium">Low</th>
                      <th className="px-2 py-2 text-right font-medium">Boys</th>
                      <th className="px-2 py-2 text-right font-medium">Girls</th>
                      <th className="px-2 py-2 text-right font-medium">Pass</th>
                    </tr>
                  </thead>
                  <tbody>
                    {subjectSummaries.map((s, i) => (
                      <tr
                        key={s.subjectId}
                        className="border-b border-border/60 transition-colors hover:bg-muted/50"
                        style={{ animation: "em-fade-up .5s ease both", animationDelay: `${i * 40}ms` }}
                      >
                        <td className="py-2 pr-3">
                          <span className="font-medium">{s.name}</span>
                          <Badge variant={s.isCore ? "info" : "secondary"} className="ml-2 text-[10px]">
                            {s.isCore ? "Core" : "Elective"}
                          </Badge>
                          <span className="block text-[11px] text-muted-foreground">
                            {s.teacherName ?? "No teacher assigned"}
                          </span>
                        </td>
                        <td className="px-2 py-2 text-right tabular-nums">{s.entered}</td>
                        <td className="px-2 py-2 text-right font-semibold tabular-nums">
                          {s.mean ?? "—"}
                        </td>
                        <td className="px-2 py-2 text-right tabular-nums">{s.median ?? "—"}</td>
                        <td className="px-2 py-2 text-right tabular-nums">{s.sd ?? "—"}</td>
                        <td className="px-2 py-2 text-right tabular-nums text-emerald-600 dark:text-emerald-400">
                          {s.highest ?? "—"}
                        </td>
                        <td className="px-2 py-2 text-right tabular-nums text-rose-600 dark:text-rose-400">
                          {s.lowest ?? "—"}
                        </td>
                        <td className="px-2 py-2 text-right tabular-nums">{s.boysMean ?? "—"}</td>
                        <td className="px-2 py-2 text-right tabular-nums">{s.girlsMean ?? "—"}</td>
                        <td className="px-2 py-2 text-right">
                          <span
                            className={cn(
                              "rounded-full px-2 py-0.5 text-xs font-semibold text-white",
                              (s.passRate ?? 0) >= 70
                                ? "bg-emerald-600"
                                : (s.passRate ?? 0) >= 50
                                  ? "bg-amber-500"
                                  : "bg-rose-600",
                            )}
                          >
                            {s.passRate ?? 0}%
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </Reveal>

          <Reveal delay={60}>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Gender comparison</CardTitle>
                <CardDescription>Mean score by subject, boys vs girls</CardDescription>
              </CardHeader>
              <CardContent>
                <BarChart
                  data={subjectSummaries.map((s) => ({
                    label: s.shortName,
                    value: s.boysMean,
                    secondary: s.girlsMean,
                  }))}
                  primaryLabel="Boys"
                  secondaryLabel="Girls"
                  suffix="%"
                  height={240}
                />
              </CardContent>
            </Card>
          </Reveal>
        </div>
      ) : null}

      {tab === "grades" ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Reveal>
            <Card className="h-full">
              <CardHeader>
                <CardTitle className="text-base">Grade distribution per subject</CardTitle>
                <CardDescription>
                  100% stacked — how each subject&apos;s entries split across grades 1–9.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <StackedGradeBar
                  rows={subjectSummaries.map((s) => ({
                    label: s.name,
                    sublabel: s.isCore ? "core" : "elective",
                    counts: s.gradeCounts,
                  }))}
                />
              </CardContent>
            </Card>
          </Reveal>

          <Reveal delay={80}>
            <Card className="h-full">
              <CardHeader>
                <CardTitle className="text-base">Grade × subject matrix</CardTitle>
                <CardDescription>Number of students awarded each grade.</CardDescription>
              </CardHeader>
              <CardContent>
                <Heatmap
                  columns={dataset.subjects.map((s) => s.name)}
                  rows={[1, 2, 3, 4, 5, 6, 7, 8, 9].map((grade) => ({
                    label: `Grade ${grade}`,
                    cells: subjectSummaries.map((s) => s.gradeCounts[grade] ?? 0),
                  }))}
                  min={0}
                  max={Math.max(1, ...subjectSummaries.flatMap((s) => Object.values(s.gradeCounts)))}
                  suffix=""
                  colourFor={(v) => (v === 0 ? "#e2e8f0" : undefined)}
                  compact
                />
                <p className="mt-3 text-xs text-muted-foreground">
                  Darker cells mean more students on that grade. Grade 1–3 = distinction band.
                </p>
              </CardContent>
            </Card>
          </Reveal>

          <Reveal delay={120} className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Students at risk</CardTitle>
                <CardDescription>
                  Students with two or more failing subjects — flagged automatically.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {rows.filter((r) => r.failures >= 2).length === 0 ? (
                  <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
                    <Award className="h-5 w-5" />
                    No student has two or more failing subjects. Excellent cohort performance.
                  </div>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {rows
                      .filter((r) => r.failures >= 2)
                      .map((r, i) => (
                        <div
                          key={r.student.id}
                          className="flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50/60 p-3 dark:border-rose-900 dark:bg-rose-950/30"
                          style={{ animation: "em-fade-up .5s ease both", animationDelay: `${i * 50}ms` }}
                        >
                          <AlertTriangle className="h-5 w-5 shrink-0 text-rose-600" />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold">{r.student.fullName}</p>
                            <p className="text-xs text-muted-foreground">
                              {r.failures} failing · avg {r.average?.toFixed(1) ?? "—"} · agg{" "}
                              {r.aggregate ?? "—"}
                            </p>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </Reveal>
        </div>
      ) : null}

      {tab === "matrix" ? (
        <Reveal>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <GraduationCap className="h-4 w-4 text-primary" />
                Student × subject performance matrix
              </CardTitle>
              <CardDescription>
                Every score in {cls.name} for {assessment.name}. Hover a cell for the exact value.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Heatmap
                columns={dataset.subjects.map((s) => s.name)}
                rows={rows.map((r) => ({
                  label: r.student.fullName,
                  sublabel: r.student.code,
                  cells: dataset.subjects.map((s) => r.totals[s.id] ?? null),
                }))}
                min={0}
                max={100}
                compact
              />
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" /> 0
                  </span>
                  <span className="mx-1 h-2 w-24 rounded-full bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-600" />
                  <span className="h-2.5 w-2.5 rounded-sm bg-emerald-600" /> 100
                </span>
                <span>{rows.length} students × {dataset.subjects.length} subjects</span>
              </div>
            </CardContent>
          </Card>
        </Reveal>
      ) : null}

      <p className="pb-2 text-center text-xs text-muted-foreground">
        Want the printable version? Open the{" "}
        <Link href={`/broadsheet?class=${cls.id}&assessment=${assessment.id}`} className="text-primary underline-offset-4 hover:underline">
          broadsheet
        </Link>{" "}
        or{" "}
        <Link href={`/rankings?class=${cls.id}&assessment=${assessment.id}`} className="text-primary underline-offset-4 hover:underline">
          rankings
        </Link>
        .
      </p>
    </>
  );
}

function AnalysisSkeleton() {
  return (
    <>
      <SkeletonBlock className="h-40 w-full rounded-3xl" />
      <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <SkeletonBlock key={i} className="h-28 w-full" />
        ))}
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <SkeletonBlock className="h-80 lg:col-span-2" />
        <SkeletonBlock className="h-80" />
      </div>
    </>
  );
}
