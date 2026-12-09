import { Suspense } from "react";
import { Trophy, Medal, Crown, Users, Sparkles, TrendingUp } from "lucide-react";
import { requireSession } from "@/lib/auth/guards";
import { loadResultsDataset } from "@/lib/data/results";
import {
  buildClassRankings,
  buildRankingRows,
  resolveAssessment,
  resolveClass,
} from "@/lib/data/analytics";
import { PageHeader } from "@/components/dashboard/page-header";
import { FilterPills } from "@/components/dashboard/filter-pills";
import { ExportCsvButton } from "@/components/dashboard/export-actions";
import { Reveal } from "@/components/motion/reveal";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SkeletonBlock } from "@/components/ui/loading";
import { cn, ordinal } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Rankings" };

export default async function RankingsPage({
  searchParams,
}: {
  searchParams: Promise<{ class?: string; assessment?: string; mode?: string }>;
}) {
  const params = await searchParams;
  await requireSession();

  return (
    <div className="space-y-5">
      <Suspense fallback={<SkeletonBlock className="h-96 w-full rounded-3xl" />}>
        <RankingsContent
          classId={params.class}
          assessmentId={params.assessment}
          mode={params.mode ?? "students"}
        />
      </Suspense>
    </div>
  );
}

async function RankingsContent({
  classId,
  assessmentId,
  mode,
}: {
  classId?: string;
  assessmentId?: string;
  mode: string;
}) {
  const dataset = await loadResultsDataset();
  const assessment = resolveAssessment(dataset, assessmentId);
  const cls = resolveClass(dataset, classId);

  if (!assessment || !cls) {
    return (
      <Card>
        <CardContent className="py-16 text-center text-sm text-muted-foreground">
          No data to rank yet.
        </CardContent>
      </Card>
    );
  }

  const { rows, positions } = buildRankingRows(dataset, cls.id, assessment.id);
  const classRankings = buildClassRankings(dataset, assessment.id);

  const bySubject = dataset.subjects.map((subject) => ({
    subject,
    entries: rows
      .map((row) => {
        const index = rows.indexOf(row);
        return {
          row,
          total: row.totals[subject.id],
          position: positions.get(subject.id)?.[index] ?? null,
        };
      })
      .filter((e) => e.total !== null)
      .sort((a, b) => (a.position ?? 999) - (b.position ?? 999))
      .slice(0, 3),
  }));

  const podium = rows.slice(0, 3);
  const csvRows: (string | number | null)[][] = [
    ["Position", "Student", "Student ID", "Gender", "Average", "Aggregate", "Subjects counted"],
    ...rows.map((r) => [
      r.position,
      r.student.fullName,
      r.student.code,
      r.student.gender,
      r.average,
      r.aggregate,
      Object.values(r.totals).filter((t) => t !== null).length,
    ]),
    [],
    ["SUBJECT RANKINGS"],
    ["Subject", "1st", "2nd", "3rd"],
    ...bySubject.map((s) => [
      s.subject.name,
      s.entries[0] ? `${s.entries[0].row.student.fullName} (${s.entries[0].total})` : "—",
      s.entries[1] ? `${s.entries[1].row.student.fullName} (${s.entries[1].total})` : "—",
      s.entries[2] ? `${s.entries[2].row.student.fullName} (${s.entries[2].total})` : "—",
    ]),
    [],
    ["CLASS RANKINGS"],
    ["Rank", "Class", "Average", "Students", "Pass %"],
    ...classRankings.map((c) => [c.rank, c.class.name, c.summary.average, c.summary.cohortSize, c.summary.passRate]),
  ];

  return (
    <>
      <PageHeader
        title="Rankings & Positions"
        subtitle="Aggregate, raw-score and per-subject rankings — computed automatically, with ties handled properly."
        icon={<Trophy className="h-6 w-6" />}
        variant="gold"
        badge={
          dataset.source === "demo" ? (
            <Badge className="gap-1 border-transparent bg-black/20 text-slate-900">
              <Sparkles className="h-3 w-3" /> Demo data
            </Badge>
          ) : (
            <Badge variant="success">Live data</Badge>
          )
        }
        actions={
          <ExportCsvButton
            rows={csvRows}
            filename={`rankings-${cls.name.replace(/\s+/g, "-")}.csv`}
            label="Export rankings"
          />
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
          <FilterPills
            param="mode"
            label="View"
            options={[
              { value: "students", label: "Students" },
              { value: "subjects", label: "By subject" },
              { value: "classes", label: "By class" },
            ]}
            current={mode}
            size="sm"
          />
        </div>
      </PageHeader>

      {mode === "students" ? (
        <>
          {/* Podium */}
          <Reveal>
            <div className="grid gap-3 sm:grid-cols-3">
              {podium.map((row, index) => {
                const heights = ["sm:mt-0", "sm:mt-4", "sm:mt-8"];
                const medals = [
                  { colour: "from-amber-400 to-amber-600", icon: Crown, label: "1st" },
                  { colour: "from-slate-300 to-slate-500", icon: Medal, label: "2nd" },
                  { colour: "from-orange-400 to-orange-700", icon: Medal, label: "3rd" },
                ];
                const medal = medals[index];
                const Icon = medal.icon;
                return (
                  <div
                    key={row.student.id}
                    className={cn(
                      "group relative overflow-hidden rounded-2xl border bg-card p-5 shadow-soft transition-transform duration-300 hover:-translate-y-1 hover:shadow-lift",
                      heights[index],
                    )}
                    style={{ animation: "em-flip-in .7s cubic-bezier(.22,1,.36,1) both", animationDelay: `${index * 120}ms` }}
                  >
                    <div
                      aria-hidden
                      className={cn("absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r", medal.colour)}
                    />
                    <div className="flex items-center justify-between">
                      <span
                        className={cn(
                          "flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br text-white shadow",
                          medal.colour,
                        )}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="text-2xl font-black text-muted-foreground/20">
                        {medal.label}
                      </span>
                    </div>
                    <p className="mt-3 truncate text-base font-bold">{row.student.fullName}</p>
                    <p className="text-xs text-muted-foreground">
                      {row.student.code} · {row.student.className}
                    </p>
                    <div className="mt-3 flex items-end justify-between">
                      <div>
                        <p className="text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                          {row.average?.toFixed(1) ?? "—"}
                          <span className="ml-1 text-xs font-normal text-muted-foreground">avg</span>
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Aggregate <strong className="text-foreground">{row.aggregate ?? "—"}</strong>
                        </p>
                      </div>
                      <Badge variant="gold">{ordinal(row.position ?? index + 1)}</Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          </Reveal>

          <Reveal delay={80}>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Users className="h-4 w-4 text-primary" /> Full class ranking — {cls.name}
                </CardTitle>
                <CardDescription>
                  {rows.length} students · {assessment.name}. Sorted by aggregate, then average.
                </CardDescription>
              </CardHeader>
              <CardContent className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-sm">
                  <thead>
                    <tr className="border-b text-left text-xs uppercase tracking-wide text-muted-foreground">
                      <th className="py-2 pr-2 font-medium">Pos</th>
                      <th className="px-2 py-2 font-medium">Student</th>
                      <th className="px-2 py-2 text-center font-medium">Subjects</th>
                      <th className="px-2 py-2 text-right font-medium">Average</th>
                      <th className="px-2 py-2 text-right font-medium">Aggregate</th>
                      <th className="px-2 py-2 font-medium">Best subject</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row, index) => (
                      <tr
                        key={row.student.id}
                        className={cn(
                          "border-b border-border/60 transition-colors hover:bg-muted/50",
                          index === 0 && "bg-amber-50/60 dark:bg-amber-950/20",
                        )}
                        style={{ animation: "em-fade-up .4s ease both", animationDelay: `${Math.min(index, 20) * 25}ms` }}
                      >
                        <td className="py-2 pr-2">
                          <span
                            className={cn(
                              "inline-flex h-7 min-w-7 items-center justify-center rounded-full px-1.5 text-xs font-bold",
                              (row.position ?? 99) <= 3
                                ? "bg-gradient-to-br from-amber-400 to-amber-600 text-white shadow"
                                : "bg-muted text-muted-foreground",
                            )}
                          >
                            {row.position ?? "—"}
                          </span>
                        </td>
                        <td className="px-2 py-2">
                          <p className="font-medium leading-tight">{row.student.fullName}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {row.student.code} · {row.student.gender === "M" ? "Male" : "Female"}
                          </p>
                        </td>
                        <td className="px-2 py-2 text-center tabular-nums">
                          {Object.values(row.totals).filter((t) => t !== null).length}/
                          {dataset.subjects.length}
                        </td>
                        <td className="px-2 py-2 text-right font-semibold tabular-nums">
                          {row.average?.toFixed(1) ?? "—"}
                        </td>
                        <td className="px-2 py-2 text-right font-bold tabular-nums">
                          {row.aggregate ?? "—"}
                        </td>
                        <td className="px-2 py-2">
                          {row.bestSubject ? (
                            <span className="inline-flex items-center gap-1 text-xs">
                              <TrendingUp className="h-3 w-3 text-emerald-600" />
                              <span className="truncate">{row.bestSubject.name}</span>
                              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                                {row.bestSubject.total.toFixed(0)}
                              </span>
                            </span>
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </Reveal>
        </>
      ) : null}

      {mode === "subjects" ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {bySubject.map((entry, index) => (
            <Reveal key={entry.subject.id} delay={index * 50}>
              <Card className="h-full">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center justify-between gap-2 text-sm">
                    <span className="truncate">{entry.subject.name}</span>
                    <Badge variant={entry.subject.isCore ? "info" : "secondary"} className="shrink-0 text-[10px]">
                      {entry.subject.isCore ? "Core" : "Elective"}
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {entry.entries.length === 0 ? (
                    <p className="text-xs text-muted-foreground">No scores recorded.</p>
                  ) : (
                    entry.entries.map((e, i) => (
                      <div
                        key={e.row.student.id}
                        className="flex items-center gap-2.5 rounded-xl border bg-muted/30 px-2.5 py-1.5"
                        style={{ animation: "em-fade-in .4s ease both", animationDelay: `${i * 80}ms` }}
                      >
                        <span
                          className={cn(
                            "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white",
                            i === 0
                              ? "bg-gradient-to-br from-amber-400 to-amber-600"
                              : i === 1
                                ? "bg-gradient-to-br from-slate-300 to-slate-500"
                                : "bg-gradient-to-br from-orange-400 to-orange-700",
                          )}
                        >
                          {e.position}
                        </span>
                        <span className="min-w-0 flex-1 truncate text-xs font-medium">
                          {e.row.student.fullName}
                        </span>
                        <span className="text-xs font-bold tabular-nums">{e.total?.toFixed(1)}</span>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </Reveal>
          ))}
        </div>
      ) : null}

      {mode === "classes" ? (
        <Reveal>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Class ranking — {assessment.name}</CardTitle>
              <CardDescription>Whole-school comparison by average performance.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {classRankings.map((entry, index) => {
                const width = entry.summary.average ?? 0;
                return (
                  <div
                    key={entry.class.id}
                    className="group flex items-center gap-3"
                    style={{ animation: "em-fade-up .5s ease both", animationDelay: `${index * 70}ms` }}
                  >
                    <span
                      className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                        entry.rank === 1
                          ? "bg-gradient-to-br from-amber-400 to-amber-600 text-white shadow"
                          : "bg-muted text-muted-foreground",
                      )}
                    >
                      {entry.rank}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="mb-1 flex items-baseline justify-between gap-2">
                        <p className="truncate text-sm font-medium">
                          {entry.class.name}
                          <span className="ml-1.5 text-xs text-muted-foreground">
                            {entry.class.classTeacherName ?? "No class teacher"}
                          </span>
                        </p>
                        <p className="shrink-0 text-xs font-semibold tabular-nums">
                          {entry.summary.average ?? "—"}%
                          <span className="ml-1.5 font-normal text-muted-foreground">
                            agg {entry.summary.aggregate ?? "—"}
                          </span>
                        </p>
                      </div>
                      <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-blue-600 via-violet-500 to-emerald-500 transition-all duration-700 group-hover:brightness-110"
                          style={{ width: `${Math.min(100, width)}%` }}
                        />
                      </div>
                    </div>
                    <Badge variant="outline" className="hidden shrink-0 sm:inline-flex">
                      {entry.summary.cohortSize} students
                    </Badge>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </Reveal>
      ) : null}
    </>
  );
}
