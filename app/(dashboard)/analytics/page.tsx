import { Suspense } from "react";
import {
  LineChart as LineIcon,
  Sparkles,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  BrainCircuit,
  Users,
  Activity,
} from "lucide-react";
import { requireSession } from "@/lib/auth/guards";
import { loadResultsDataset } from "@/lib/data/results";
import {
  buildClassRows,
  buildClassSummary,
  buildStudentHistory,
  resolveAssessment,
  resolveClass,
} from "@/lib/data/analytics";
import {
  describe,
  projectNextScore,
  projectAggregate,
  performanceBand,
} from "@/lib/computation/engine";
import { PageHeader } from "@/components/dashboard/page-header";
import { FilterPills } from "@/components/dashboard/filter-pills";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { ExportCsvButton } from "@/components/dashboard/export-actions";
import { Reveal } from "@/components/motion/reveal";
import { LineChart } from "@/components/charts/line-chart";
import { BarChart } from "@/components/charts/bar-chart";
import { RadialGauge } from "@/components/charts/radial-gauge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { SkeletonBlock } from "@/components/ui/loading";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Predictive & Tracking Analytics" };

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ class?: string; assessment?: string; student?: string }>;
}) {
  const params = await searchParams;
  await requireSession();

  return (
    <div className="space-y-5">
      <Suspense fallback={<SkeletonBlock className="h-96 w-full rounded-3xl" />}>
        <AnalyticsContent
          classId={params.class}
          assessmentId={params.assessment}
          studentId={params.student}
        />
      </Suspense>
    </div>
  );
}

async function AnalyticsContent({
  classId,
  assessmentId,
  studentId,
}: {
  classId?: string;
  assessmentId?: string;
  studentId?: string;
}) {
  const dataset = await loadResultsDataset();
  const assessment = resolveAssessment(dataset, assessmentId);
  const cls = resolveClass(dataset, classId);

  if (!assessment || !cls) {
    return (
      <Card>
        <CardContent className="py-16 text-center text-sm text-muted-foreground">
          No data yet.
        </CardContent>
      </Card>
    );
  }

  const rows = buildClassRows(dataset, cls.id, assessment.id);
  const summary = buildClassSummary(rows, cls.name);

  // Per-student trend + projection
  const projections = rows.map((row) => {
    const history = buildStudentHistory(dataset, row.student.id);
    const averages = history.map((h) => h.average);
    const aggregates = history.map((h) => h.aggregate);
    const projection = projectNextScore(history.map((h) => ({ label: h.assessment.name, average: h.average })));
    const aggregateProjection = projectAggregate(aggregates);
    const trend = (() => {
      const clean = averages.filter((a): a is number => a !== null);
      if (clean.length < 2) return 0;
      return Math.round((clean[clean.length - 1] - clean[clean.length - 2]) * 10) / 10;
    })();
    return { row, history, projection, aggregateProjection, trend, averages };
  });

  const selected =
    projections.find((p) => p.row.student.id === studentId) ?? projections[0];

  const improved = [...projections].sort((a, b) => b.trend - a.trend).slice(0, 5);
  const declining = [...projections].sort((a, b) => a.trend - b.trend).slice(0, 5);

  const atRisk = projections.filter(
    (p) =>
      p.row.failures >= 2 ||
      (p.row.average !== null && p.row.average < 45) ||
      (p.projection !== null && p.projection.projected < 45),
  );

  const cohortAverages = dataset.assessments.map((a) => {
    const classRows = buildClassRows(dataset, cls.id, a.id);
    const clean = classRows.map((r) => r.average).filter((v): v is number => v !== null);
    return clean.length ? describe(clean).mean : null;
  });

  const labels = dataset.assessments.map((a) =>
    a.name.replace("End of Term Examination", "End of Term").replace("Mock ", "M"),
  );

  const csvRows: (string | number | null)[][] = [
    ["Student", "Average", "Aggregate", "Trend (pts)", "Projected average", "Projected aggregate", "Confidence", "Risk"],
    ...projections.map((p) => [
      p.row.student.fullName,
      p.row.average,
      p.row.aggregate,
      p.trend,
      p.projection?.projected ?? null,
      p.aggregateProjection?.projected ?? null,
      p.projection?.confidence ?? null,
      p.row.failures >= 2 ? "At risk" : "On track",
    ]),
  ];

  const studentHistory = selected
    ? buildStudentHistory(dataset, selected.row.student.id)
    : [];

  return (
    <>
      <PageHeader
        title="Predictive & Tracking Analytics"
        subtitle={`Trend lines, most improved, predicted BECE aggregate and at-risk flags for ${cls.name}. Projections are labelled estimates, never facts.`}
        icon={<LineIcon className="h-6 w-6" />}
        variant="sunset"
        badge={
          dataset.source === "demo" ? (
            <Badge variant="gold" className="gap-1">
              <Sparkles className="h-3 w-3" /> Demo data
            </Badge>
          ) : (
            <Badge variant="success">Live data</Badge>
          )
        }
        actions={<ExportCsvButton rows={csvRows} filename={`analytics-${cls.name.replace(/\s+/g, "-")}.csv`} />}
      >
        <div className="space-y-2.5">
          <FilterPills
            param="class"
            label="Class"
            options={dataset.classes.map((c) => ({ value: c.id, label: c.name }))}
            current={cls.id}
            size="sm"
          />
          <FilterPills
            param="assessment"
            label="Assessment"
            options={dataset.assessments.map((a) => ({ value: a.id, label: a.name }))}
            current={assessment.id}
            size="sm"
          />
        </div>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Cohort average"
          value={summary.average ?? "—"}
          numericValue={summary.average ?? 0}
          decimals={1}
          suffix="%"
          icon={Activity}
          tone="blue"
          sub={summary.band.label}
        />
        <KpiCard
          label="Improving students"
          value={projections.filter((p) => p.trend > 0).length}
          numericValue={projections.filter((p) => p.trend > 0).length}
          icon={TrendingUp}
          tone="green"
          sub="trend up vs last assessment"
        />
        <KpiCard
          label="Declining students"
          value={projections.filter((p) => p.trend < 0).length}
          numericValue={projections.filter((p) => p.trend < 0).length}
          icon={TrendingDown}
          tone="rose"
          sub="trend down — needs support"
        />
        <KpiCard
          label="At-risk flags"
          value={atRisk.length}
          numericValue={atRisk.length}
          icon={AlertTriangle}
          tone="amber"
          sub="2+ fails, avg < 45 or projected < 45"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Reveal className="lg:col-span-2">
          <Card className="h-full">
            <CardHeader>
              <CardTitle className="text-base">Performance tracking — cohort average</CardTitle>
              <CardDescription>
                How {cls.name} moves from assessment to assessment.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <LineChart
                labels={labels}
                series={[
                  { label: `${cls.name} average`, points: cohortAverages, colour: "#2563eb" },
                  {
                    label: "School target",
                    points: labels.map(() => 65),
                    colour: "#94a3b8",
                    dashed: true,
                  },
                ]}
                min={30}
                max={100}
                suffix="%"
                height={260}
              />
            </CardContent>
          </Card>
        </Reveal>

        <Reveal delay={80}>
          <Card className="h-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <BrainCircuit className="h-4 w-4 text-violet-600" />
                Cohort projection
              </CardTitle>
              <CardDescription>Linear estimate from past averages.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center gap-3">
              {(() => {
                const projection = projectNextScore(
                  cohortAverages.map((a, i) => ({ label: labels[i], average: a })),
                );
                return (
                  <>
                    <RadialGauge
                      value={projection?.projected ?? null}
                      label="next average"
                      caption={
                        projection
                          ? projection.slope > 0
                            ? `Rising ${projection.slope} pts/assessment`
                            : `Falling ${Math.abs(projection.slope)} pts/assessment`
                          : "Not enough data"
                      }
                      size={170}
                      colour={projection && projection.slope >= 0 ? "#7c3aed" : "#e11d48"}
                      colourTo={projection && projection.slope >= 0 ? "#c4b5fd" : "#fda4af"}
                    />
                    <div className="w-full space-y-1.5 rounded-xl bg-muted/50 p-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">Confidence</span>
                        <span className="font-semibold">
                          {projection ? `${Math.round(projection.confidence * 100)}%` : "—"}
                        </span>
                      </div>
                      <Progress value={(projection?.confidence ?? 0) * 100} className="h-1.5" />
                      <p className="pt-1 text-[10px] leading-relaxed text-muted-foreground">
                        Estimates assume the current trend continues. Always review with a teacher
                        before acting.
                      </p>
                    </div>
                  </>
                );
              })()}
            </CardContent>
          </Card>
        </Reveal>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Reveal>
          <Card className="h-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <TrendingUp className="h-4 w-4 text-emerald-600" /> Most improved
              </CardTitle>
              <CardDescription>
            Biggest positive movement since the last assessment
            {declining[0] ? ` — watch ${declining[0].row.student.fullName} (${declining[0].trend})` : ""}.
          </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {improved.map((p, i) => (
                <div
                  key={p.row.student.id}
                  className="flex items-center gap-3 rounded-xl border bg-emerald-50/50 p-2.5 dark:bg-emerald-950/20"
                  style={{ animation: "em-fade-up .5s ease both", animationDelay: `${i * 60}ms` }}
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{p.row.student.fullName}</p>
                    <p className="text-[11px] text-muted-foreground">
                      avg {p.row.average ?? "—"} · agg {p.row.aggregate ?? "—"}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "shrink-0 rounded-full px-2 py-0.5 text-xs font-bold",
                      p.trend >= 0 ? "bg-emerald-600 text-white" : "bg-rose-600 text-white",
                    )}
                  >
                    {p.trend > 0 ? "+" : ""}
                    {p.trend}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
        </Reveal>

        <Reveal delay={80}>
          <Card className="h-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <AlertTriangle className="h-4 w-4 text-rose-600" /> At-risk watchlist
              </CardTitle>
              <CardDescription>Students flagged for intervention — with projected aggregate.</CardDescription>
            </CardHeader>
            <CardContent>
              {atRisk.length === 0 ? (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
                  No students currently flagged. Keep monitoring each assessment.
                </div>
              ) : (
                <div className="max-h-[320px] space-y-2 overflow-y-auto pr-1">
                  {atRisk.map((p, i) => (
                    <div
                      key={p.row.student.id}
                      className="flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50/60 p-2.5 dark:border-rose-900 dark:bg-rose-950/25"
                      style={{ animation: "em-fade-up .5s ease both", animationDelay: `${i * 45}ms` }}
                    >
                      <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{p.row.student.fullName}</p>
                        <p className="text-[11px] text-muted-foreground">
                          {p.row.failures} failing · avg {p.row.average ?? "—"}
                          {p.projection ? ` · proj ${p.projection.projected}` : ""}
                        </p>
                      </div>
                      <Badge variant="destructive" className="shrink-0 text-[10px]">
                        {performanceBand(p.projection?.projected ?? p.row.average).label}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </Reveal>
      </div>

      {/* Student drill-down */}
      {selected ? (
        <Reveal>
          <Card>
            <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 space-y-0">
              <div>
                <CardTitle className="text-base">
                  Student trend — {selected.row.student.fullName}
                </CardTitle>
                <CardDescription>
                  {selected.row.student.code} · {cls.name} ·{" "}
                  {selected.projection
                    ? `projected next average ${selected.projection.projected}% (${Math.round(selected.projection.confidence * 100)}% confidence)`
                    : "not enough history to project"}
                </CardDescription>
              </div>
              <Badge variant="outline">Pick a student below</Badge>
            </CardHeader>
            <CardContent className="space-y-4">
              <LineChart
                labels={labels}
                series={[
                  {
                    label: "Average",
                    points: studentHistory.map((h) => h.average),
                    colour: "#2563eb",
                  },
                  {
                    label: "Aggregate (inverted)",
                    points: studentHistory.map((h) => (h.aggregate === null ? null : 100 - h.aggregate * 1.5)),
                    colour: "#10b981",
                  },
                ]}
                min={20}
                max={100}
                suffix="%"
                height={220}
              />

              <div className="grid gap-2 sm:grid-cols-3">
                {studentHistory.map((h, i) => (
                  <div
                    key={h.assessment.id}
                    className="rounded-xl border bg-muted/30 p-3"
                    style={{ animation: "em-fade-up .5s ease both", animationDelay: `${i * 60}ms` }}
                  >
                    <p className="truncate text-[11px] font-medium text-muted-foreground">
                      {h.assessment.name}
                    </p>
                    <p className="mt-1 text-lg font-bold tabular-nums">
                      {h.average?.toFixed(1) ?? "—"}
                      <span className="text-xs font-normal text-muted-foreground"> avg</span>
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Agg {h.aggregate ?? "—"} · Pos {h.position ?? "—"}
                      {h.cohortSize ? `/${h.cohortSize}` : ""}
                    </p>
                  </div>
                ))}
              </div>

              <div className="scroll-fade flex gap-1.5 overflow-x-auto pb-1">
                {projections.map((p) => (
                  <a
                    key={p.row.student.id}
                    href={`?class=${cls.id}&assessment=${assessment.id}&student=${p.row.student.id}`}
                    className={cn(
                      "shrink-0 rounded-full border px-2.5 py-1 text-[11px] transition-colors",
                      p.row.student.id === selected.row.student.id
                        ? "border-primary bg-primary text-primary-foreground"
                        : "hover:bg-muted",
                    )}
                  >
                    {p.row.student.fullName}
                  </a>
                ))}
              </div>
            </CardContent>
          </Card>
        </Reveal>
      ) : null}

      <Reveal delay={60}>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Predicted aggregate vs current</CardTitle>
            <CardDescription>
              Projected BECE aggregate (lower is better) against the latest recorded aggregate.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <BarChart
              data={projections
                .filter((p) => p.aggregateProjection)
                .slice(0, 12)
                .map((p) => ({
                  label: p.row.student.lastName,
                  value: p.row.aggregate,
                  secondary: p.aggregateProjection?.projected ?? null,
                  sublabel: p.row.student.firstName,
                }))}
              max={54}
              height={240}
              primaryLabel="Current aggregate"
              secondaryLabel="Projected"
            />
            <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
              <Users className="h-3.5 w-3.5" />
              Showing the first 12 students in rank order. Export the CSV for the full cohort.
            </p>
          </CardContent>
        </Card>
      </Reveal>
    </>
  );
}
