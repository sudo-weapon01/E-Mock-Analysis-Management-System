import { Suspense } from "react";
import { Table2, Info, FileSpreadsheet, Sparkles } from "lucide-react";
import { requireSession } from "@/lib/auth/guards";
import { loadResultsDataset } from "@/lib/data/results";
import { resolveAssessment, resolveClass, studentsInClass } from "@/lib/data/analytics";
import { PageHeader } from "@/components/dashboard/page-header";
import { FilterPills } from "@/components/dashboard/filter-pills";
import { ScoreGrid, type GridEntry } from "@/components/results/score-grid";
import { SheetApproval } from "@/components/results/sheet-approval";
import { loadSheetState } from "@/lib/data/sheets";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SkeletonBlock } from "@/components/ui/loading";

export const dynamic = "force-dynamic";
export const metadata = { title: "Results & Score Entry" };

export default async function ResultsPage({
  searchParams,
}: {
  searchParams: Promise<{ class?: string; assessment?: string; subject?: string }>;
}) {
  const params = await searchParams;
  await requireSession();

  return (
    <div className="space-y-5">
      <Suspense fallback={<SkeletonBlock className="h-96 w-full rounded-3xl" />}>
        <ResultsContent
          classId={params.class}
          assessmentId={params.assessment}
          subjectId={params.subject}
        />
      </Suspense>
    </div>
  );
}

async function ResultsContent({
  classId,
  assessmentId,
  subjectId,
}: {
  classId?: string;
  assessmentId?: string;
  subjectId?: string;
}) {
  const { profile } = await requireSession();
  const dataset = await loadResultsDataset();
  const assessment = resolveAssessment(dataset, assessmentId);
  const cls = resolveClass(dataset, classId);
  const subject = dataset.subjects.find((s) => s.id === subjectId) ?? dataset.subjects[0];

  if (!assessment || !cls || !subject) {
    return (
      <Card>
        <CardContent className="py-16 text-center text-sm text-muted-foreground">
          Add a class, a subject and an assessment first.
        </CardContent>
      </Card>
    );
  }

  const students = studentsInClass(dataset, cls.id);
  const scoreIndex = new Map<string, (typeof dataset.scores)[number]>();
  for (const score of dataset.scores) {
    if (score.assessmentId === assessment.id && score.subjectId === subject.id) {
      scoreIndex.set(score.studentId, score);
    }
  }

  const initial: Record<string, GridEntry> = {};
  const studentIds: Record<string, string> = {};
  for (const student of students) {
    const row = scoreIndex.get(student.id);
    initial[student.id] = {
      classScore: row?.classScore ?? null,
      examScore: row?.examScore ?? null,
      isAbsent: row?.isAbsent ?? false,
    };
    studentIds[student.id] = student.id;
  }

  const gridStudents = students.map((s) => ({ id: s.id, code: s.code, name: s.fullName }));

  // Approval state for this exact class-subject sheet (Section: workflow).
  const realSession = dataset.source === "live";
  const sheet = realSession
    ? await loadSheetState({
        schoolId: dataset.school.id,
        assessmentId: assessment.id,
        classId: cls.id,
        subjectId: subject.id,
      })
    : null;
  const sheetStatus = sheet?.status ?? "DRAFT";
  const locked = sheetStatus === "APPROVED";
  const canReview = profile.role === "ADMIN";
  const canSubmit =
    realSession && ["ADMIN", "CLASS_TEACHER", "SUBJECT_TEACHER"].includes(profile.role);

  return (
    <>
      <PageHeader
        title="Results & Score Entry"
        subtitle={
          dataset.source === "demo"
            ? "Type a mark and watch the total, grade and position recompute instantly — this is the live computation engine running on sample data."
            : "Enter class and exam scores. Totals, grades and subject positions compute automatically and save as you go."
        }
        icon={<Table2 className="h-6 w-6" />}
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
            param="subject"
            label="Subject"
            options={dataset.subjects.map((s) => ({
              value: s.id,
              label: s.name,
              hint: undefined,
            }))}
            current={subject.id}
            size="sm"
          />
        </div>
      </PageHeader>

      <Card className="animate-fade-up">
        <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <FileSpreadsheet className="h-4 w-4 text-primary" />
              {subject.name} — {cls.name}
            </CardTitle>
            <CardDescription>
              {assessment.name}
              {assessment.termName ? ` · ${assessment.termName}` : ""}
              {assessment.yearName ? ` · ${assessment.yearName}` : ""} · {students.length} students
            </CardDescription>
          </div>
          <div className="flex flex-col items-end gap-2">
            <Badge variant={subject.isCore ? "info" : "secondary"}>
              {subject.isCore ? "Core subject" : "Elective"}
            </Badge>
            {realSession ? (
              <SheetApproval
                assessmentId={assessment.id}
                classId={cls.id}
                subjectId={subject.id}
                sheetId={sheet?.id ?? null}
                status={sheetStatus}
                returnComment={sheet?.returnComment ?? null}
                submittedAt={sheet?.submittedAt ?? null}
                canReview={canReview}
                canSubmit={canSubmit}
              />
            ) : null}
          </div>
        </CardHeader>
        <CardContent>
          {students.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-14 text-center text-sm text-muted-foreground">
              <Info className="h-6 w-6" />
              No active students in {cls.name} yet.
            </div>
          ) : (
            <ScoreGrid
              students={gridStudents}
              studentIds={studentIds}
              classId={cls.id}
              subjectId={subject.id}
              assessmentId={assessment.id}
              schoolId={dataset.school.id}
              demo={dataset.source === "demo"}
              classWeight={dataset.school.scoreWeightClass}
              examWeight={dataset.school.scoreWeightExam}
              initial={initial}
              locked={locked}
            />
          )}
        </CardContent>
      </Card>
    </>
  );
}
