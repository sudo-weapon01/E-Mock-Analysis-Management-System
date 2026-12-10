import "server-only";
import { buildClassRows, type StudentRow } from "@/lib/data/analytics";
import { pickRemark, DEFAULT_GRADE_SCALE } from "@/lib/computation/engine";
import type { Dataset } from "@/lib/data/types";

export interface CardRemarks {
  classTeacher: string;
  headTeacher: string;
  conduct: string | null;
  attitude: string | null;
  interest: string | null;
  attendancePresent: number | null;
  attendanceTotal: number | null;
  promotedTo: string;
  nextTermBegins: string | null;
}

export interface CardData {
  row: StudentRow;
  remarks: CardRemarks;
  subjects: Array<{
    name: string;
    classScore: number | null;
    examScore: number | null;
    total: number | null;
    grade: number | null;
    remark: string | null;
    position: number | null;
  }>;
}

/**
 * Assembles everything a report card shows — computed rows, generated remarks
 * from the school's remark bank, and per-subject marks — for one class and one
 * assessment. Shared by the on-screen cards and the PDF renderer.
 */
export function buildCards(dataset: Dataset, classId: string, assessmentId: string): CardData[] {
  const assessment = dataset.assessments.find((entry) => entry.id === assessmentId);
  const cls = dataset.classes.find((entry) => entry.id === classId);
  if (!assessment || !cls) return [];

  const scale = dataset.gradingScale ?? DEFAULT_GRADE_SCALE;
  const rows = buildClassRows(dataset, cls.id, assessment.id, scale);
  const scoreIndex = new Map<string, Dataset["scores"][number]>();
  for (const score of dataset.scores) {
    if (score.assessmentId !== assessment.id) continue;
    scoreIndex.set(`${score.studentId}:${score.subjectId}`, score);
  }

  return rows.map((row) => {
    const meta = dataset.reportMeta.find(
      (entry) => entry.studentId === row.student.id && entry.assessmentId === assessment.id,
    );

    const trend = (() => {
      const index = dataset.assessments.findIndex((entry) => entry.id === assessment.id);
      if (index <= 0) return null;
      const previous = dataset.results.get(
        `${dataset.assessments[index - 1].id}:${row.student.id}:all`,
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
      fallbackRemark(row.average, "class");

    const headTeacher =
      meta?.headTeacherRemark ??
      pickRemark(
        dataset.remarkRules,
        { aggregate: row.aggregate, average: row.average, trend },
        "HEAD_TEACHER",
      ) ??
      fallbackRemark(row.average, "head");

    const subjects = dataset.subjects
      .filter((subject) => subject.isCore || row.totals[subject.id] !== null)
      .map((subject) => {
        const score = scoreIndex.get(`${row.student.id}:${subject.id}`);
        const band = scale.find(
          (entry) =>
            row.totals[subject.id] !== null &&
            (row.totals[subject.id] as number) >= entry.min_score &&
            (row.totals[subject.id] as number) <= entry.max_score,
        );
        return {
          name: subject.name,
          classScore: score?.classScore ?? null,
          examScore: score?.examScore ?? null,
          total: row.totals[subject.id] ?? null,
          grade: row.graded[subject.id] ?? null,
          remark: band?.remark ?? null,
          position: row.subjectPositions[subject.id] ?? null,
        };
      });

    return {
      row,
      remarks: {
        classTeacher,
        headTeacher,
        conduct: meta?.conduct ?? null,
        attitude: meta?.attitude ?? null,
        interest: meta?.interest ?? null,
        attendancePresent: meta?.attendancePresent ?? null,
        attendanceTotal: meta?.attendanceTotal ?? null,
        promotedTo: meta?.promotedTo ?? (cls.level < 3 ? `JHS ${cls.level + 1}` : "Completed JHS"),
        nextTermBegins: null,
      },
      subjects,
    };
  });
}

function fallbackRemark(average: number | null, who: "class" | "head"): string {
  if (average === null) return "Marks incomplete — please see the class teacher.";
  const band =
    average >= 75
      ? "Excellent"
      : average >= 65
        ? "Very good"
        : average >= 55
          ? "Good"
          : average >= 45
            ? "Fair"
            : "Needs support";

  return who === "class"
    ? `${band} performance this term. Keep working steadily and ask for help where needed.`
    : `${band} result. Continue to aim higher next term.`;
}
