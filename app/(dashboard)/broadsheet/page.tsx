import { Suspense } from "react";
import { LayoutGrid, Crown, ArrowDownUp, Sparkles } from "lucide-react";
import { requireSession } from "@/lib/auth/guards";
import { loadResultsDataset } from "@/lib/data/results";
import {
  buildClassRows,
  buildClassSummary,
  buildSubjectSummaries,
  resolveAssessment,
  resolveClass,
} from "@/lib/data/analytics";
import { PageHeader } from "@/components/dashboard/page-header";
import { FilterPills } from "@/components/dashboard/filter-pills";
import { ExportCsvButton, PrintButton } from "@/components/dashboard/export-actions";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SkeletonBlock } from "@/components/ui/loading";
import { gradeColours } from "@/components/charts/palette";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Broadsheet" };

export default async function BroadsheetPage({
  searchParams,
}: {
  searchParams: Promise<{ class?: string; assessment?: string }>;
}) {
  const params = await searchParams;
  await requireSession();

  return (
    <div className="space-y-5">
      <Suspense fallback={<SkeletonBlock className="h-96 w-full rounded-3xl" />}>
        <BroadsheetContent classId={params.class} assessmentId={params.assessment} />
      </Suspense>
    </div>
  );
}

async function BroadsheetContent({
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
          Nothing to show yet — add a class and an assessment.
        </CardContent>
      </Card>
    );
  }

  const rows = buildClassRows(dataset, cls.id, assessment.id);
  const summary = buildClassSummary(rows, cls.name);
  const subjectSummaries = buildSubjectSummaries(dataset, cls.id, assessment.id);
  const subjects = dataset.subjects;

  const csvRows: (string | number | null)[][] = [
    [
      "Position",
      "Student ID",
      "Name",
      "Gender",
      ...subjects.flatMap((s) => [s.name, `${s.code ?? ""} pos`]),
      "Total",
      "Average",
      "Aggregate",
      "Failures",
    ],
    ...rows.map((r) => [
      r.position,
      r.student.code,
      r.student.fullName,
      r.student.gender,
      ...subjects.flatMap((s) => [r.totals[s.id] ?? "—", r.subjectPositions[s.id] ?? "—"]),
      r.positionsTotal,
      r.average,
      r.aggregate,
      r.failures,
    ]),
    [],
    ["SUBJECT SUMMARY"],
    ["Subject", "Entered", "Mean", "Highest", "Lowest", "Pass %"],
    ...subjectSummaries.map((s) => [s.name, s.entered, s.mean, s.highest, s.lowest, s.passRate]),
  ];

  return (
    <>
      <div className="no-print space-y-5">
        <PageHeader
          title="Broadsheet"
          subtitle={`Every student × every subject for ${cls.name} — totals, aggregates and positions in one grid. Ready for landscape A4 printing.`}
          icon={<LayoutGrid className="h-6 w-6" />}
          variant="night"
          badge={
            dataset.source === "demo" ? (
              <Badge variant="gold" className="gap-1">
                <Sparkles className="h-3 w-3" /> Demo data
              </Badge>
            ) : (
              <Badge variant="success">Live data</Badge>
            )
          }
          actions={
            <>
              <PrintButton label="Print A4 landscape" />
              <ExportCsvButton
                rows={csvRows}
                filename={`broadsheet-${cls.name.replace(/\s+/g, "-")}-${assessment.name.replace(/\s+/g, "-")}.csv`}
              />
            </>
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

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatTile label="Students" value={String(summary.cohortSize)} tone="from-blue-600 to-blue-400" />
          <StatTile label="Class average" value={`${summary.average ?? "—"}%`} tone="from-emerald-600 to-emerald-400" />
          <StatTile label="Average aggregate" value={String(summary.aggregate ?? "—")} tone="from-violet-600 to-violet-400" />
          <StatTile label="Subject pass rate" value={`${summary.passRate ?? 0}%`} tone="from-amber-500 to-amber-300" />
        </div>
      </div>

      {/* Printable broadsheet */}
      <div className="print-sheet rounded-2xl border bg-card p-4 shadow-soft sm:p-6">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-2 border-b pb-3">
          <div>
            <h2 className="text-lg font-bold">{dataset.school.name}</h2>
            <p className="text-xs text-muted-foreground">
              {dataset.school.address ?? ""} {dataset.school.phone ? `· ${dataset.school.phone}` : ""}
            </p>
            <p className="mt-1 text-sm font-semibold">
              {assessment.name} broadsheet — {cls.name}
              {assessment.termName ? ` · ${assessment.termName}` : ""}
              {assessment.yearName ? ` · ${assessment.yearName}` : ""}
            </p>
          </div>
          <div className="text-right text-xs text-muted-foreground">
            <p>Printed {new Date().toLocaleDateString("en-GB", { dateStyle: "long" })}</p>
            <p>
              Weights: class {dataset.school.scoreWeightClass}% · exam{" "}
              {dataset.school.scoreWeightExam}%
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[11px]">
            <thead>
              <tr className="bg-slate-900 text-white">
                <th className="sticky left-0 z-10 bg-slate-900 px-2 py-2 text-left font-semibold">Pos</th>
                <th className="sticky left-8 z-10 bg-slate-900 px-2 py-2 text-left font-semibold">Student</th>
                {subjects.map((subject) => (
                  <th key={subject.id} className="px-1.5 py-2 text-center font-semibold" title={subject.name}>
                    <span className="block max-w-[54px] truncate">{subject.code ?? subject.name.slice(0, 4)}</span>
                    <span className="block text-[9px] font-normal text-white/60">
                      {subject.isCore ? "core" : "elec"}
                    </span>
                  </th>
                ))}
                <th className="px-2 py-2 text-center font-semibold">Total</th>
                <th className="px-2 py-2 text-center font-semibold">Avg</th>
                <th className="px-2 py-2 text-center font-semibold">Agg</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.student.id} className="border-b border-border/60 odd:bg-muted/30">
                  <td className="sticky left-0 z-10 bg-inherit px-2 py-1.5 font-bold tabular-nums">
                    {row.position ?? "—"}
                    {row.position === 1 ? <Crown className="ml-0.5 inline h-3 w-3 text-amber-500" /> : null}
                  </td>
                  <td className="sticky left-8 z-10 min-w-[150px] bg-inherit px-2 py-1.5">
                    <span className="font-medium">{row.student.fullName}</span>
                    <span className="ml-1 text-[9px] text-muted-foreground">{row.student.code}</span>
                  </td>
                  {subjects.map((subject) => {
                    const total = row.totals[subject.id];
                    const grade = row.graded[subject.id];
                    return (
                      <td
                        key={subject.id}
                        className={cn(
                          "px-1.5 py-1.5 text-center tabular-nums",
                          total === null && "text-muted-foreground/50",
                        )}
                      >
                        <span className="font-medium">{total === null ? "—" : total.toFixed(1)}</span>
                        {grade ? (
                          <span
                            className="ml-0.5 inline-flex h-3.5 w-3.5 items-center justify-center rounded-full text-[8px] font-bold text-white align-middle"
                            style={{ background: gradeColours[grade] }}
                          >
                            {grade}
                          </span>
                        ) : null}
                      </td>
                    );
                  })}
                  <td className="px-2 py-1.5 text-center font-semibold tabular-nums">
                    {row.positionsTotal.toFixed(1)}
                  </td>
                  <td className="px-2 py-1.5 text-center font-semibold tabular-nums">
                    {row.average?.toFixed(1) ?? "—"}
                  </td>
                  <td className="px-2 py-1.5 text-center font-bold tabular-nums">
                    {row.aggregate ?? "—"}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-slate-900 bg-muted/60 font-semibold">
                <td className="sticky left-0 z-10 bg-muted px-2 py-2" colSpan={2}>
                  <span className="inline-flex items-center gap-1">
                    <ArrowDownUp className="h-3 w-3" /> SUBJECT SUMMARY — mean / highest / lowest
                  </span>
                </td>
                {subjectSummaries.map((s) => (
                  <td key={s.subjectId} className="px-1 py-2 text-center text-[10px] tabular-nums">
                    <span className="block font-bold">{s.mean ?? "—"}</span>
                    <span className="block text-emerald-600 dark:text-emerald-400">{s.highest ?? "—"}</span>
                    <span className="block text-rose-600 dark:text-rose-400">{s.lowest ?? "—"}</span>
                  </td>
                ))}
                <td className="px-2 py-2 text-center" colSpan={3}>
                  Pass rate {summary.passRate ?? 0}%
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="mt-4 grid gap-3 border-t pt-3 text-[10px] text-muted-foreground sm:grid-cols-3">
          <p>
            <strong className="text-foreground">Grade key:</strong>{" "}
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((g) => (
              <span key={g} className="mr-1 inline-flex items-center gap-0.5">
                <span
                  className="inline-block h-2 w-2 rounded-full"
                  style={{ background: gradeColours[g] }}
                />
                {g}
              </span>
            ))}
          </p>
          <p>
            <strong className="text-foreground">Aggregate:</strong> sum of core grades + best{" "}
            {dataset.school.bestNElectives} electives. Lower is better.
          </p>
          <p className="sm:text-right">
            Head teacher: {dataset.school.headTeacherName ?? "____________________"}
          </p>
        </div>
      </div>

      <div className="no-print">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">How to read this broadsheet</CardTitle>
            <CardDescription>Three numbers per cell? No — score plus grade badge.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 text-sm text-muted-foreground sm:grid-cols-2">
            <p>
              <strong className="text-foreground">Pos</strong> is the student&apos;s class position by
              aggregate (ties share a position). The crown marks the top student.
            </p>
            <p>
              <strong className="text-foreground">Totals</strong> combine the class score and exam
              score using your school&apos;s weights, then map to a grade via your grading scale.
            </p>
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function StatTile({ label, value, tone }: { label: string; value: string; tone: string }) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border bg-card p-4 shadow-soft transition-transform duration-200 hover:-translate-y-0.5">
      <div
        aria-hidden
        className={cn("absolute inset-x-0 top-0 h-1 bg-gradient-to-r", tone)}
      />
      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-bold tabular-nums">{value}</p>
    </div>
  );
}
