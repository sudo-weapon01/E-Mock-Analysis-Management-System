import {
  describe,
  gradeFor,
  gradeDistribution,
  performanceBand,
  rankPositions,
  DEFAULT_GRADE_SCALE,
  type GradeBand,
} from "@/lib/computation/engine";
import { cache } from "react";
import type { Dataset, DatasetAssessment, DatasetStudent } from "@/lib/data/types";
import { resultKey } from "@/lib/data/types";

/** Resolve the active assessment: requested id, else the most recent one. */
export function resolveAssessment(dataset: Dataset, assessmentId?: string): DatasetAssessment | null {
  if (!dataset.assessments.length) return null;
  if (assessmentId) {
    const found = dataset.assessments.find((a) => a.id === assessmentId);
    if (found) return found;
  }
  return dataset.assessments[dataset.assessments.length - 1];
}

export function resolveClass(dataset: Dataset, classId?: string) {
  if (classId) {
    const found = dataset.classes.find((c) => c.id === classId);
    if (found) return found;
  }
  return dataset.classes[0] ?? null;
}

export function studentsInClass(dataset: Dataset, classId: string) {
  return dataset.students
    .filter((s) => s.classId === classId)
    .sort((a, b) => a.lastName.localeCompare(b.lastName));
}

export interface StudentRow {
  student: DatasetStudent;
  totals: Record<string, number | null>;
  subjectPositions: Record<string, number | null>;
  graded: Record<string, number | null>;
  overall: number;
  average: number | null;
  aggregate: number | null;
  position: number | null;
  cohortSize: number;
  failures: number;
  bestSubject: { id: string; name: string; total: number } | null;
  weakestSubject: { id: string; name: string; total: number } | null;
  /** Sum of all subject totals (raw score total). */
  positionsTotal: number;
}

/** One fully-computed row per student for a class + assessment. */
export function buildClassRows(
  dataset: Dataset,
  classId: string,
  assessmentId: string,
  scale: GradeBand[] = dataset.gradingScale ?? DEFAULT_GRADE_SCALE,
): StudentRow[] {
  const students = studentsInClass(dataset, classId);
  const scoreIndex = new Map<string, Dataset["scores"][number]>();
  for (const score of dataset.scores) {
    if (score.assessmentId === assessmentId) {
      scoreIndex.set(`${score.studentId}:${score.subjectId}`, score);
    }
  }

  const rows = students.map((student) => {
    const totals: Record<string, number | null> = {};
    for (const subject of dataset.subjects) {
      totals[subject.id] = scoreIndex.get(`${student.id}:${subject.id}`)?.total ?? null;
    }

    const overallRow = dataset.results.get(resultKey(assessmentId, student.id, "all"));
    const entered = dataset.subjects
      .map((subject) => ({ subject, total: totals[subject.id] }))
      .filter((e): e is { subject: Dataset["subjects"][number]; total: number } => e.total !== null)
      .sort((a, b) => b.total - a.total);

    const graded: Record<string, number | null> = {};
    for (const subject of dataset.subjects) {
      graded[subject.id] = gradeFor(totals[subject.id], scale)?.grade ?? null;
    }

    const subjectPositions: Record<string, number | null> = {};
    for (const subject of dataset.subjects) {
      subjectPositions[subject.id] = null;
    }

    const failures = dataset.subjects.filter((subject) => {
      const band = gradeFor(totals[subject.id], scale);
      return band ? !band.is_pass : false;
    }).length;

    return {
      student,
      totals,
      subjectPositions,
      graded,
      overall: overallRow?.position ?? 0,
      average: overallRow?.average ?? (entered.length
        ? Math.round((entered.reduce((a, e) => a + e.total, 0) / entered.length) * 10) / 10
        : null),
      aggregate: overallRow?.aggregate ?? null,
      position: overallRow?.position ?? null,
      cohortSize: students.length,
      failures,
      positionsTotal: Math.round(entered.reduce((a, e) => a + e.total, 0) * 10) / 10,
      bestSubject: entered[0] ? { id: entered[0].subject.id, name: entered[0].subject.name, total: entered[0].total } : null,
      weakestSubject: entered.length
        ? {
            id: entered[entered.length - 1].subject.id,
            name: entered[entered.length - 1].subject.name,
            total: entered[entered.length - 1].total,
          }
        : null,
    } satisfies StudentRow;
  });

  // Fill in per-subject positions from the pre-computed result rows.
  for (const row of rows) {
    for (const subject of dataset.subjects) {
      row.subjectPositions[subject.id] =
        dataset.results.get(resultKey(assessmentId, row.student.id, subject.id))?.position ?? null;
    }
  }

  return rows.sort((a, b) => (a.position ?? 999) - (b.position ?? 999));
}

export interface SubjectSummary {
  subjectId: string;
  name: string;
  shortName: string;
  isCore: boolean;
  teacherName: string | null;
  entered: number;
  mean: number | null;
  median: number | null;
  sd: number | null;
  highest: number | null;
  lowest: number | null;
  passRate: number | null;
  gradeCounts: Record<number, number>;
  boysMean: number | null;
  girlsMean: number | null;
}

export function buildSubjectSummaries(
  dataset: Dataset,
  classId: string,
  assessmentId: string,
  scale: GradeBand[] = dataset.gradingScale ?? DEFAULT_GRADE_SCALE,
): SubjectSummary[] {
  const students = studentsInClass(dataset, classId);
  const genderById = new Map(students.map((s) => [s.id, s.gender]));
  const scoreIndex = new Map<string, number | null>();
  for (const score of dataset.scores) {
    if (score.assessmentId === assessmentId) {
      scoreIndex.set(`${score.studentId}:${score.subjectId}`, score.total);
    }
  }

  const totalsBySubject = dataset.subjects.map((subject) => ({
    subject,
    totals: students.map((s) => scoreIndex.get(`${s.id}:${subject.id}`) ?? null),
  }));

  const dist = new Map(
    gradeDistribution(
      totalsBySubject.map((t) => ({ subjectId: t.subject.id, totals: t.totals })),
      scale,
    ).map((d) => [d.subjectId, d]),
  );

  return totalsBySubject.map(({ subject, totals }) => {
    const clean = totals.filter((t): t is number => t !== null);
    const stats = describe(clean);
    const boys = students
      .map((s, i) => ({ gender: genderById.get(s.id), total: totals[i] }))
      .filter((x) => x.total !== null);
    const boysClean = boys.filter((x) => x.gender === "M").map((x) => x.total as number);
    const girlsClean = boys.filter((x) => x.gender === "F").map((x) => x.total as number);
    const distribution = dist.get(subject.id);

    return {
      subjectId: subject.id,
      name: subject.name,
      shortName: subject.name.length > 16 ? `${subject.name.slice(0, 15)}…` : subject.name,
      isCore: subject.isCore,
      teacherName: subject.teacherName,
      entered: stats.count,
      mean: stats.mean,
      median: stats.median,
      sd: stats.sd,
      highest: stats.max,
      lowest: stats.min,
      passRate: distribution?.passRate ?? null,
      gradeCounts: distribution?.counts ?? {},
      boysMean: boysClean.length
        ? Math.round((boysClean.reduce((a, b) => a + b, 0) / boysClean.length) * 10) / 10
        : null,
      girlsMean: girlsClean.length
        ? Math.round((girlsClean.reduce((a, b) => a + b, 0) / girlsClean.length) * 10) / 10
        : null,
    };
  });
}

export interface ClassSummary {
  className: string;
  cohortSize: number;
  entered: number;
  average: number | null;
  aggregate: number | null;
  bestAverage: number | null;
  bestStudent: StudentRow | null;
  failures: number;
  band: { label: string; colour: string };
  passRate: number | null;
  genderSplit: { boys: number; girls: number };
  gradeHistogram: { grade: number; count: number }[];
}

export function buildClassSummary(
  rows: StudentRow[],
  className: string,
  scale: GradeBand[] = DEFAULT_GRADE_SCALE,
): ClassSummary {
  const averages = rows.map((r) => r.average).filter((a): a is number => a !== null);
  const aggregates = rows.map((r) => r.aggregate).filter((a): a is number => a !== null);
  const sorted = [...rows].sort((a, b) => (b.average ?? -1) - (a.average ?? -1));

  const gradeHistogram = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((grade) => ({
    grade,
    count: rows.reduce(
      (sum, r) => sum + Object.values(r.graded).filter((g) => g === grade).length,
      0,
    ),
  }));

  const totalEntries = gradeHistogram.reduce((a, g) => a + g.count, 0);
  // Pass/fail always comes from the grade scale, never a hard-coded grade number,
  // so a school that treats grade 8 as a pass gets that behaviour automatically.
  const passingGrades = new Set(scale.filter((b) => b.is_pass).map((b) => b.grade));
  const passes = gradeHistogram
    .filter((g) => passingGrades.has(g.grade))
    .reduce((a, g) => a + g.count, 0);

  const average = averages.length
    ? Math.round((averages.reduce((a, b) => a + b, 0) / averages.length) * 10) / 10
    : null;

  return {
    className,
    cohortSize: rows.length,
    entered: rows.filter((r) => r.average !== null).length,
    average,
    aggregate: aggregates.length
      ? Math.round((aggregates.reduce((a, b) => a + b, 0) / aggregates.length) * 10) / 10
      : null,
    bestAverage: sorted[0]?.average ?? null,
    bestStudent: sorted[0] ?? null,
    failures: rows.reduce((a, r) => a + r.failures, 0),
    band: performanceBand(average),
    passRate: totalEntries ? Math.round((passes / totalEntries) * 1000) / 10 : null,
    genderSplit: {
      boys: rows.filter((r) => r.student.gender === "M").length,
      girls: rows.filter((r) => r.student.gender === "F").length,
    },
    gradeHistogram,
  };
}

/** Ranked list of classes in a level (used by Rankings → class rankings). */
export function buildClassRankings(dataset: Dataset, assessmentId: string) {
  return dataset.classes
    .map((cls) => {
      const rows = buildClassRows(dataset, cls.id, assessmentId);
      const summary = buildClassSummary(rows, cls.name, dataset.gradingScale ?? DEFAULT_GRADE_SCALE);
      return { class: cls, summary };
    })
    .sort((a, b) => (b.summary.average ?? -1) - (a.summary.average ?? -1))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

/**
 * Overall school-wide summary used by the dashboard and analysis header.
 *
 * Wrapped in React `cache` so a page that charts several assessments (the
 * dashboard trend line, for example) computes each cohort only once per
 * request instead of rebuilding every class row per assessment.
 */
export const buildSchoolSummary = cache(function buildSchoolSummary(
  dataset: Dataset,
  assessmentId: string,
) {
  const classSummaries = dataset.classes.map((cls) => {
    const rows = buildClassRows(dataset, cls.id, assessmentId);
    return {
      cls,
      rows,
      summary: buildClassSummary(rows, cls.name, dataset.gradingScale ?? DEFAULT_GRADE_SCALE),
    };
  });

  const allRows = classSummaries.flatMap((c) => c.rows);
  const averages = allRows.map((r) => r.average).filter((a): a is number => a !== null);

  const subjectMeans = dataset.subjects.map((subject) => {
    const totals = dataset.scores
      .filter((s) => s.assessmentId === assessmentId && s.subjectId === subject.id && s.total !== null)
      .map((s) => s.total as number);
    const stats = describe(totals);
    return { subject, mean: stats.mean, entered: stats.count };
  });

  return {
    students: dataset.students.length,
    classes: dataset.classes.length,
    subjects: dataset.subjects.length,
    entries: dataset.scores.filter((s) => s.assessmentId === assessmentId && s.total !== null).length,
    average: averages.length
      ? Math.round((averages.reduce((a, b) => a + b, 0) / averages.length) * 10) / 10
      : null,
    band: performanceBand(
      averages.length ? averages.reduce((a, b) => a + b, 0) / averages.length : null,
    ),
    classSummaries,
    subjectMeans,
    passRate: (() => {
      const bands = allRows.flatMap((r) =>
        Object.values(r.graded).filter((g): g is number => g !== null),
      );
      if (!bands.length) return null;
      const passing = new Set(
        (dataset.gradingScale ?? DEFAULT_GRADE_SCALE).filter((b) => b.is_pass).map((b) => b.grade),
      );
      return Math.round((bands.filter((g) => passing.has(g)).length / bands.length) * 1000) / 10;
    })(),
  };
});

/** Student trend across every assessment in the dataset. */
export function buildStudentHistory(dataset: Dataset, studentId: string) {
  return dataset.assessments.map((assessment) => {
    const overall = dataset.results.get(resultKey(assessment.id, studentId, "all"));
    const subjectTotals = dataset.subjects.map((subject) => {
      const score = dataset.scores.find(
        (s) => s.studentId === studentId && s.subjectId === subject.id && s.assessmentId === assessment.id,
      );
      return { subject, total: score?.total ?? null, classScore: score?.classScore ?? null, examScore: score?.examScore ?? null };
    });
    return {
      assessment,
      average: overall?.average ?? null,
      aggregate: overall?.aggregate ?? null,
      position: overall?.position ?? null,
      cohortSize: overall?.cohortSize ?? null,
      subjectTotals,
    };
  });
}

/** Positions of every student per subject, used by the rankings table. */
export function buildRankingRows(dataset: Dataset, classId: string, assessmentId: string) {
  const rows = buildClassRows(dataset, classId, assessmentId);
  const subjectTotals = dataset.subjects.map((subject) => ({
    subjectId: subject.id,
    totals: rows.map((r) => r.totals[subject.id] ?? null),
  }));
  const positions = new Map<string, (number | null)[]>();
  for (const { subjectId, totals } of subjectTotals) {
    positions.set(subjectId, rankPositions(totals));
  }
  return { rows, positions };
}
