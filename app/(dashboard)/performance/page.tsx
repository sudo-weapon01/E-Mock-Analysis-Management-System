import { Suspense } from "react";
import Link from "next/link";
import { Gauge, Sparkles, TrendingUp, TrendingDown, Users, Target, Minus } from "lucide-react";
import { requireSession } from "@/lib/auth/guards";
import { loadResultsDataset } from "@/lib/data/results";
import {
  buildSubjectSummaries,
  resolveAssessment,
  resolveClass,
} from "@/lib/data/analytics";
import { PageHeader } from "@/components/dashboard/page-header";
import { FilterPills } from "@/components/dashboard/filter-pills";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { Reveal } from "@/components/motion/reveal";
import { BarChart } from "@/components/charts/bar-chart";
import { LineChart } from "@/components/charts/line-chart";
import { RadialGauge } from "@/components/charts/radial-gauge";
import { Heatmap } from "@/components/charts/heatmap";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SkeletonBlock } from "@/components/ui/loading";
import { cn } from "@/lib/utils";
import { describe } from "@/lib/computation/engine";

export const dynamic = "force-dynamic";
export const metadata = { title: "Subject Teacher Performance" };

export default async function PerformancePage({
  searchParams,
}: {
  searchParams: Promise<{ class?: string; assessment?: string }>;
}) {
  const params = await searchParams;
  await requireSession();

  return (
    <div className="space-y-5">
      <Suspense fallback={<SkeletonBlock className="h-96 w-full rounded-3xl" />}>
        <PerformanceContent classId={params.class} assessmentId={params.assessment} />
      </Suspense>
    </div>
  );
}

async function PerformanceContent({
  classId,
  assessmentId,
}: {
  classId?: string;
  assessmentId?: string;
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

  const subjects = buildSubjectSummaries(dataset, cls.id, assessment.id);

  // Trend per subject across every assessment (class mean), for tracking.
  const subjectTrends = dataset.subjects.map((subject) => {
    const points = dataset.assessments.map((a) => {
      const totals = dataset.scores
        .filter((s) => s.assessmentId === a.id && s.subjectId === subject.id && s.total !== null)
        .map((s) => s.total as number);
      const stats = describe(totals);
      return stats.mean;
    });
    return { subject, points };
  });

  const trendDelta = (points: (number | null)[]) => {
    const clean = points.filter((p): p is number => p !== null);
    if (clean.length < 2) return 0;
    return Math.round((clean[clean.length - 1] - clean[clean.length - 2]) * 10) / 10;
  };

  const teacherRows = subjects.map((s) => {
    const trend = subjectTrends.find((t) => t.subject.id === s.subjectId)?.points ?? [];
    return {
      ...s,
      delta: trendDelta(trend),
      trend,
    };
  });

  const strongest = [...teacherRows].sort((a, b) => (b.mean ?? 0) - (a.mean ?? 0))[0];
  const weakest = [...teacherRows].sort((a, b) => (a.mean ?? 0) - (b.mean ?? 0))[0];
  const mostImproved = [...teacherRows].sort((a, b) => b.delta - a.delta)[0];
  const genderGap = teacherRows.reduce((max, s) => {
    if (s.boysMean === null || s.girlsMean === null) return max;
    const gap = Math.abs(s.boysMean - s.girlsMean);
    return gap > max.gap ? { gap, subject: s } : max;
  }, { gap: 0, subject: teacherRows[0] });

  const assessmentLabels = dataset.assessments.map((a) =>
    a.name.replace("End of Term Examination", "End of Term").replace("Mock ", "M"),
  );

  return (
    <>
      <PageHeader
        title="Subject Teacher Performance"
        subtitle={`How each subject is performing in ${cls.name} — means, pass rates, gender gaps and improvement trends per teacher.`}
        icon={<Gauge className="h-6 w-6" />}
        variant="mint"
        badge={
          dataset.source === "demo" ? (
            <Badge variant="gold" className="gap-1">
              <Sparkles className="h-3 w-3" /> Demo data
            </Badge>
          ) : (
            <Badge variant="success">Live data</Badge>
          )
        }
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
          label="Strongest subject"
          value={strongest?.name ?? "—"}
          icon={TrendingUp}
          tone="green"
          sub={`Mean ${strongest?.mean ?? "—"}% · ${strongest?.teacherName ?? "no teacher"}`}
        />
        <KpiCard
          label="Needs attention"
          value={weakest?.name ?? "—"}
          icon={Target}
          tone="rose"
          sub={`Mean ${weakest?.mean ?? "—"}% · pass ${weakest?.passRate ?? 0}%`}
        />
        <KpiCard
          label="Most improved"
          value={mostImproved?.name ?? "—"}
          numericValue={mostImproved?.delta ?? 0}
          decimals={1}
          prefix="+"
          suffix="%"
          icon={TrendingUp}
          tone="cyan"
          sub="vs previous assessment"
        />
        <KpiCard
          label="Largest gender gap"
          value={genderGap.subject?.name ?? "—"}
          numericValue={genderGap.gap}
          decimals={1}
          suffix=" pts"
          icon={Users}
          tone="violet"
          sub={
            genderGap.subject
              ? `Boys ${genderGap.subject.boysMean} · Girls ${genderGap.subject.girlsMean}`
              : undefined
          }
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Reveal>
          <Card className="h-full">
            <CardHeader>
              <CardTitle className="text-base">Subject means — {assessment.name}</CardTitle>
              <CardDescription>Average score achieved per subject in {cls.name}.</CardDescription>
            </CardHeader>
            <CardContent>
              <BarChart
                data={teacherRows.map((s) => ({
                  label: s.shortName,
                  value: s.mean,
                  colour: s.isCore ? "#2563eb" : "#7c3aed",
                }))}
                suffix="%"
                height={240}
                primaryLabel="Mean"
              />
            </CardContent>
          </Card>
        </Reveal>

        <Reveal delay={80}>
          <Card className="h-full">
            <CardHeader>
              <CardTitle className="text-base">Performance tracking across assessments</CardTitle>
              <CardDescription>
                Class mean per subject from {assessmentLabels[0]} to{" "}
                {assessmentLabels[assessmentLabels.length - 1]}.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <LineChart
                labels={assessmentLabels}
                series={subjectTrends.slice(0, 3).map((s, i) => ({
                  label: s.subject.name,
                  colour: ["#2563eb", "#10b981", "#7c3aed"][i],
                  points: s.points,
                }))}
                min={30}
                max={100}
                suffix="%"
                height={240}
              />
            </CardContent>
          </Card>
        </Reveal>
      </div>

      <Reveal>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Teacher / subject scorecard</CardTitle>
            <CardDescription>
              Pass rate, gender split, spread and movement for every subject teacher.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {teacherRows.map((s, i) => (
                <div
                  key={s.subjectId}
                  className="group relative overflow-hidden rounded-2xl border bg-card p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lift"
                  style={{ animation: "em-fade-up .5s ease both", animationDelay: `${i * 50}ms` }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{s.name}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {s.teacherName ?? "No teacher assigned"}
                      </p>
                    </div>
                    <RadialGauge
                      value={s.passRate}
                      label="pass"
                      size={62}
                      thickness={7}
                      colour={s.passRate && s.passRate >= 70 ? "#059669" : "#f59e0b"}
                      colourTo={s.passRate && s.passRate >= 70 ? "#6ee7b7" : "#fde68a"}
                    />
                  </div>

                  <div className="mt-2 grid grid-cols-3 gap-1 text-center text-[11px]">
                    <div className="rounded-lg bg-muted/60 py-1">
                      <p className="font-bold tabular-nums">{s.mean ?? "—"}</p>
                      <p className="text-muted-foreground">mean</p>
                    </div>
                    <div className="rounded-lg bg-muted/60 py-1">
                      <p className="font-bold tabular-nums">{s.sd ?? "—"}</p>
                      <p className="text-muted-foreground">SD</p>
                    </div>
                    <div className="rounded-lg bg-muted/60 py-1">
                      <p className="font-bold tabular-nums">{s.entered}</p>
                      <p className="text-muted-foreground">entered</p>
                    </div>
                  </div>

                  <div className="mt-2 flex items-center justify-between text-[11px]">
                    <span className="text-muted-foreground">
                      Boys {s.boysMean ?? "—"} · Girls {s.girlsMean ?? "—"}
                    </span>
                    <span
                      className={cn(
                        "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-semibold",
                        s.delta > 0.4
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                          : s.delta < -0.4
                            ? "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300"
                            : "bg-muted text-muted-foreground",
                      )}
                    >
                      {s.delta > 0.4 ? (
                        <TrendingUp className="h-3 w-3" />
                      ) : s.delta < -0.4 ? (
                        <TrendingDown className="h-3 w-3" />
                      ) : (
                        <Minus className="h-3 w-3" />
                      )}
                      {s.delta > 0 ? "+" : ""}
                      {s.delta}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </Reveal>

      <Reveal delay={60}>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Subject × assessment matrix</CardTitle>
            <CardDescription>Every class mean over time — spot flat or falling lines.</CardDescription>
          </CardHeader>
          <CardContent>
            <Heatmap
              columns={assessmentLabels}
              rows={subjectTrends.map((s) => ({
                label: s.subject.name,
                sublabel: s.subject.isCore ? "core" : "elective",
                cells: s.points,
              }))}
              min={30}
              max={95}
              suffix="%"
            />
            <p className="mt-3 text-xs text-muted-foreground">
              Compare with the{" "}
              <Link href="/analytics" className="text-primary underline-offset-4 hover:underline">
                analytics dashboard
              </Link>{" "}
              for per-student trends and projections.
            </p>
          </CardContent>
        </Card>
      </Reveal>
    </>
  );
}
