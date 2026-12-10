import { Suspense } from "react";
import Link from "next/link";
import { FileText, Sparkles, Stamp, MessageSquareQuote, ShieldCheck } from "lucide-react";
import { requireSession } from "@/lib/auth/guards";
import { loadResultsDataset } from "@/lib/data/results";
import {
  buildClassRows,
  resolveAssessment,
  resolveClass,
} from "@/lib/data/analytics";
import { pickRemark, DEFAULT_GRADE_SCALE } from "@/lib/computation/engine";
import { PageHeader } from "@/components/dashboard/page-header";
import { FilterPills } from "@/components/dashboard/filter-pills";
import { PrintButton } from "@/components/dashboard/export-actions";
import { ReportCard, type CardRemarks } from "./report-card";
import { VerificationControls } from "@/components/report-cards/verification-controls";
import { loadVerifications } from "@/lib/data/verifications";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SkeletonBlock } from "@/components/ui/loading";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Report Cards" };

export default async function ReportCardsPage({
  searchParams,
}: {
  searchParams: Promise<{ class?: string; assessment?: string; student?: string; all?: string }>;
}) {
  const params = await searchParams;
  await requireSession();

  return (
    <div className="space-y-5">
      <Suspense fallback={<SkeletonBlock className="h-[600px] w-full rounded-3xl" />}>
        <ReportCardsContent
          classId={params.class}
          assessmentId={params.assessment}
          studentId={params.student}
          showAll={params.all === "1"}
        />
      </Suspense>
    </div>
  );
}

async function ReportCardsContent({
  classId,
  assessmentId,
  studentId,
  showAll,
}: {
  classId?: string;
  assessmentId?: string;
  studentId?: string;
  showAll: boolean;
}) {
  const { profile } = await requireSession();
  const dataset = await loadResultsDataset();
  const assessment = resolveAssessment(dataset, assessmentId);
  const cls = resolveClass(dataset, classId);

  if (!assessment || !cls) {
    return (
      <Card>
        <CardContent className="py-16 text-center text-sm text-muted-foreground">
          Add a class and an assessment to generate report cards.
        </CardContent>
      </Card>
    );
  }

  const rows = buildClassRows(dataset, cls.id, assessment.id);
  const visible = showAll ? rows : rows.filter((r) => r.student.id === (studentId ?? rows[0]?.student.id));
  const verifications =
    dataset.source === "live" ? await loadVerifications(dataset.school.id, assessment.id) : new Map();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";
  const canIssue = ["ADMIN", "CLASS_TEACHER"].includes(profile.role);
  const pdfHref = (student?: string) =>
    `/report-cards/pdf?class=${cls.id}&assessment=${assessment.id}${student ? `&student=${student}` : "&all=1"}`;
  const scale = dataset.gradingScale ?? DEFAULT_GRADE_SCALE;

  // Next term begins (best-effort from the assessment label; schools can set it in Settings).
  const nextTermBegins = null as string | null;

  function remarksFor(studentIdValue: string, rowIndex: number): CardRemarks {
    const row = rows[rowIndex];
    const meta = dataset.reportMeta.find(
      (m) => m.studentId === studentIdValue && m.assessmentId === assessment!.id,
    );

    const trend = (() => {
      const index = dataset.assessments.findIndex((a) => a.id === assessment!.id);
      if (index <= 0) return null;
      const previous = dataset.results.get(
        `${dataset.assessments[index - 1].id}:${studentIdValue}:all`,
      );
      if (!previous?.average || row.average === null) return null;
      return Math.round((row.average - previous.average) * 10) / 10;
    })();

    const classTeacher =
      meta?.classTeacherRemark ??
      pickRemark(
        dataset.remarkRules,
        { aggregate: row.aggregate, average: row.average, trend },
        "CLASS_TEACHER",
      ) ??
      autoRemark(row.average, trend, row.failures);

    const headTeacher =
      meta?.headTeacherRemark ??
      pickRemark(
        dataset.remarkRules,
        { aggregate: row.aggregate, average: row.average, trend },
        "HEAD_TEACHER",
      ) ??
      autoHeadRemark(row.average, row.position, row.cohortSize);

    return {
      classTeacher,
      headTeacher,
      conduct: meta?.conduct ?? null,
      attitude: meta?.attitude ?? null,
      interest: meta?.interest ?? null,
      attendancePresent: meta?.attendancePresent ?? null,
      attendanceTotal: meta?.attendanceTotal ?? null,
      nextTermBegins,
      promotedTo: meta?.promotedTo ?? (cls!.level < 3 ? `JHS ${cls!.level + 1}` : "Completed"),
    };
  }

  const selected = rows.find((r) => r.student.id === studentId) ?? rows[0];

  return (
    <>
      <div className="no-print space-y-5">
        <PageHeader
          title="Report Cards"
          subtitle="Neatly designed, print-ready terminal reports with photo, subject breakdown, aggregate, position, both teachers' remarks, signature and stamp."
          icon={<FileText className="h-6 w-6" />}
          variant="aurora"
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
              {dataset.source === "live" ? (
                <a
                  href={pdfHref(showAll ? undefined : selected?.student.id)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-md bg-white px-3 text-sm font-semibold text-primary transition-colors hover:bg-white/90"
                >
                  <FileText className="h-4 w-4" aria-hidden />
                  Download PDF{showAll ? ` (${visible.length})` : ""}
                </a>
              ) : null}
              <PrintButton
                label={showAll ? `Print all (${rows.length})` : "Print this card"}
              />
              <Link
                href={`?class=${cls.id}&assessment=${assessment.id}${showAll ? "" : "&all=1"}`}
                className="inline-flex h-9 items-center rounded-md border border-white/30 bg-white/10 px-3 text-sm font-medium text-white transition-colors hover:bg-white/20"
              >
                {showAll ? "Show single" : "Show whole class"}
              </Link>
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

        <div className="grid gap-3 sm:grid-cols-3">
          <FeatureNote
            icon={<MessageSquareQuote className="h-4 w-4" />}
            title="Automatic remarks"
            body="Class and head teacher remarks are generated from aggregates, averages and trend, then editable per student."
          />
          <FeatureNote
            icon={<Stamp className="h-4 w-4" />}
            title="Stamp & signature"
            body="Your school stamp and head teacher signature images are embedded on every card."
          />
          <FeatureNote
            icon={<ShieldCheck className="h-4 w-4" />}
            title="QR verification"
            body="Each card carries a code that anyone can check at /verify — no login needed."
          />
        </div>

        {!showAll ? (
          <div className="scroll-fade flex gap-1.5 overflow-x-auto pb-1">
            {rows.map((row) => (
              <Link
                key={row.student.id}
                href={`?class=${cls.id}&assessment=${assessment.id}&student=${row.student.id}`}
                className={cn(
                  "shrink-0 rounded-full border px-2.5 py-1 text-[11px] transition-colors",
                  row.student.id === selected?.student.id
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-card hover:bg-muted",
                )}
              >
                {row.student.fullName}
              </Link>
            ))}
          </div>
        ) : null}
      </div>

      {rows.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center text-sm text-muted-foreground">
            No students in {cls.name}.
          </CardContent>
        </Card>
      ) : (
        <div className={cn("space-y-5", showAll && "print:space-y-0")}>
          {visible.map((row) => {
            const index = rows.indexOf(row);
            const remarks = remarksFor(row.student.id, index);
            const verification = verifications.get(row.student.id) ?? null;
            const code = `DEMO-${row.student.code.slice(-4)}-${assessment!.id.slice(-4).toUpperCase()}`;
            const activeVerification = verification && !verification.isRevoked ? verification : null;
            const verifyUrl =
              dataset.source === "demo"
                ? `${appUrl || "http://localhost:3000"}/verify/${code}`
                : activeVerification
                  ? `${appUrl}/verify/${activeVerification.code}`
                  : null;

            return (
              <div key={row.student.id} className="space-y-2">
                <ReportCard
                  dataset={dataset}
                  row={row}
                  assessmentName={assessment!.name}
                  termName={assessment!.termName}
                  yearName={assessment!.yearName}
                  remarks={remarks}
                  verifyUrl={verifyUrl}
                />
                {dataset.source === "live" ? (
                  <VerificationControls
                    studentId={row.student.id}
                    assessmentId={assessment!.id}
                    classId={cls.id}
                    verification={verification}
                    verifyUrl={verifyUrl}
                    canIssue={canIssue}
                    canRevoke={profile.role === "ADMIN"}
                  />
                ) : null}
              </div>
            );
          })}
        </div>
      )}

      <div className="no-print">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Grade scale in use</CardTitle>
            <CardDescription>
              {dataset.gradingScale ? "Your school's custom scale" : "Default Ghana 1–9 scale"}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {scale.map((band) => (
              <span
                key={`${band.grade}-${band.min_score}`}
                className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs"
              >
                <span
                  className="inline-flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold text-white"
                  style={{ background: ["#059669", "#10b981", "#22c55e", "#84cc16", "#eab308", "#f59e0b", "#f97316", "#ef4444", "#b91c1c"][band.grade - 1] }}
                >
                  {band.grade}
                </span>
                {band.min_score}–{Math.floor(band.max_score)} · {band.remark}
              </span>
            ))}
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function FeatureNote({
  icon,
  title,
  body,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
}) {
  return (
    <div className="flex gap-2.5 rounded-2xl border bg-card p-3 shadow-soft animate-fade-up">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold">{title}</p>
        <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">{body}</p>
      </div>
    </div>
  );
}

function autoRemark(average: number | null, trend: number | null, failures: number): string {
  if (average === null) return "No results recorded for this assessment yet.";
  const direction =
    trend === null
      ? ""
      : trend > 2
        ? " A clear improvement on the previous assessment — keep it up."
        : trend < -2
          ? " Performance has dipped since the last assessment; more effort is needed."
          : " Performance is steady.";

  if (average >= 80) return `An outstanding result. ${failures ? "" : "Excellent work overall."}${direction}`.trim();
  if (average >= 70) return `A very good result with strong understanding across subjects.${direction}`;
  if (average >= 60) return `A good, consistent result.${direction}`;
  if (average >= 50) return `A fair result. More attention to weaker subjects will help.${direction}`;
  if (average >= 40) return `Below average. Needs to revise regularly and complete assignments.${direction}`;
  return `Performance is weak. Close support at home and school is needed.${direction}`;
}

function autoHeadRemark(average: number | null, position: number | null, cohort: number): string {
  if (average === null) return "Awaiting results.";
  const top = position !== null && cohort > 0 ? position / cohort : 1;
  if (top <= 0.1) return "Excellent performance. The school is proud of this result.";
  if (top <= 0.3) return "Very good performance. Keep aiming higher.";
  if (average >= 55) return "Good effort. Aim for the next band with consistent study.";
  if (average >= 45) return "A fair result; work harder on the weaker subjects.";
  return "Unsatisfactory. Parents are kindly asked to support the student's studies at home.";
}
