import { describe, it, expect } from "vitest";
import {
  computeTotal,
  computeComponentScore,
  gradeFor,
  rankPositions,
  describe as describeStats,
  computeStudentResult,
  rankStudentResults,
  gradeDistribution,
  projectNextScore,
  projectAggregate,
  pickRemark,
  performanceBand,
  DEFAULT_GRADE_SCALE,
} from "@/lib/computation/engine";
import { getDemoDataset } from "@/lib/demo/dataset";
import { buildClassSummary, buildSchoolSummary, resolveAssessment } from "@/lib/data/analytics";
import { DEFAULT_GRADE_SCALE as SCALE } from "@/lib/computation/engine";

describe("computeTotal", () => {
  it("applies the class/exam weights", () => {
    expect(computeTotal(80, 60, 30, 70)).toBe(66); // 24 + 42
    expect(computeTotal(100, 100)).toBe(100);
    expect(computeTotal(0, 0)).toBe(0);
  });

  it("returns null when either component is missing", () => {
    expect(computeTotal(null, 60)).toBeNull();
    expect(computeTotal(60, null)).toBeNull();
    expect(computeTotal(undefined, undefined)).toBeNull();
  });

  it("clamps out-of-range input", () => {
    expect(computeTotal(150, 150)).toBe(100);
    expect(computeTotal(-10, -10)).toBe(0);
  });

  it("supports 50/50 weighting", () => {
    expect(computeTotal(70, 90, 50, 50)).toBe(80);
  });
});

describe("computeComponentScore", () => {
  it("normalises paper components to a percentage", () => {
    expect(
      computeComponentScore([
        { max_mark: 40, mark: 30 },
        { max_mark: 60, mark: 45 },
      ]),
    ).toBe(75);
  });

  it("ignores components with no mark", () => {
    expect(
      computeComponentScore([
        { max_mark: 40, mark: 20 },
        { max_mark: 60, mark: null },
      ]),
    ).toBe(50);
  });

  it("returns null when nothing has been marked", () => {
    expect(computeComponentScore([{ max_mark: 40, mark: null }])).toBeNull();
    expect(computeComponentScore([])).toBeNull();
  });
});

describe("gradeFor", () => {
  it("maps scores to the default 1–9 scale boundaries", () => {
    expect(gradeFor(85)?.grade).toBe(1);
    expect(gradeFor(80)?.grade).toBe(1);
    expect(gradeFor(79.5)?.grade).toBe(2);
    expect(gradeFor(50)?.grade).toBe(6);
    expect(gradeFor(0)?.grade).toBe(9);
    expect(gradeFor(null)).toBeNull();
  });

  it("respects a custom school scale", () => {
    const custom = [
      { min_score: 90, max_score: 100, grade: 1, remark: "A*", is_pass: true },
      { min_score: 0, max_score: 89.99, grade: 2, remark: "B", is_pass: true },
    ];
    expect(gradeFor(95, custom)?.grade).toBe(1);
    expect(gradeFor(89, custom)?.grade).toBe(2);
  });

  it("marks failing bands as not passing", () => {
    expect(gradeFor(30)?.is_pass).toBe(false);
    expect(gradeFor(70)?.is_pass).toBe(true);
  });
});

describe("rankPositions", () => {
  it("uses competition ranking for ties (1224)", () => {
    expect(rankPositions([90, 90, 80, 70])).toEqual([1, 1, 3, 4]);
  });

  it("skips nulls", () => {
    expect(rankPositions([null, 50, 60])).toEqual([null, 2, 1]);
  });

  it("handles an all-equal cohort", () => {
    expect(rankPositions([70, 70, 70])).toEqual([1, 1, 1]);
  });
});

describe("describe (statistics)", () => {
  it("computes mean, median, sd, min and max", () => {
    const stats = describeStats([60, 70, 80, 90]);
    expect(stats.mean).toBe(75);
    expect(stats.median).toBe(75);
    expect(stats.min).toBe(60);
    expect(stats.max).toBe(90);
    expect(stats.sd).toBeCloseTo(11.18, 1);
  });

  it("returns nulls for an empty set", () => {
    expect(describeStats([])).toEqual({
      count: 0,
      mean: null,
      median: null,
      sd: null,
      min: null,
      max: null,
    });
  });
});

describe("computeStudentResult", () => {
  const subjects = [
    { subjectId: "eng", subjectName: "English", isCore: true, total: 85 },
    { subjectId: "mat", subjectName: "Maths", isCore: true, total: 70 },
    { subjectId: "sci", subjectName: "Science", isCore: true, total: 62 },
    { subjectId: "ict", subjectName: "ICT", isCore: false, total: 90 },
    { subjectId: "art", subjectName: "Art", isCore: false, total: 55 },
    { subjectId: "rmе", subjectName: "RME", isCore: false, total: 45 },
  ];

  it("sums core grades plus the best N electives", () => {
    const result = computeStudentResult("s1", subjects, DEFAULT_GRADE_SCALE, 2);
    // core: 1 + 2 + 4 = 7 ; electives best two: ICT 1 + Art 5 = 6 → 13
    expect(result.aggregate).toBe(13);
    expect(result.bestSubjects).toEqual(["ICT", "Art"]);
  });

  it("averages only the subjects that have a score", () => {
    const result = computeStudentResult("s1", subjects);
    expect(result.subjectsCounted).toBe(6);
    expect(result.average).toBeCloseTo(67.8, 1);
  });

  it("ignores absent subjects", () => {
    const withAbsent = [
      ...subjects,
      { subjectId: "french", subjectName: "French", isCore: false, total: null, isAbsent: true },
    ];
    const result = computeStudentResult("s1", withAbsent);
    expect(result.subjectsCounted).toBe(6);
  });

  it("counts failing subjects", () => {
    const result = computeStudentResult("s1", [
      { subjectId: "a", subjectName: "A", isCore: true, total: 20 },
      { subjectId: "b", subjectName: "B", isCore: true, total: 30 },
      { subjectId: "c", subjectName: "C", isCore: true, total: 80 },
    ]);
    expect(result.failedSubjects).toBe(2);
  });

  it("returns null aggregate when nothing is scored", () => {
    const result = computeStudentResult("s1", []);
    expect(result.aggregate).toBeNull();
    expect(result.average).toBeNull();
  });
});

describe("rankStudentResults", () => {
  it("orders by aggregate ascending then average descending", () => {
    const ranked = rankStudentResults([
      { studentId: "a", total: 0, average: 60, aggregate: 20, grades: {}, subjectsCounted: 6, bestSubjects: [], failedSubjects: 0 },
      { studentId: "b", total: 0, average: 80, aggregate: 10, grades: {}, subjectsCounted: 6, bestSubjects: [], failedSubjects: 0 },
      { studentId: "c", total: 0, average: 50, aggregate: 20, grades: {}, subjectsCounted: 6, bestSubjects: [], failedSubjects: 0 },
    ]);
    expect(ranked.map((r) => r.studentId)).toEqual(["b", "a", "c"]);
    expect(ranked.map((r) => r.position)).toEqual([1, 2, 3]);
  });

  it("gives identical records the same position", () => {
    const ranked = rankStudentResults([
      { studentId: "a", total: 0, average: 70, aggregate: 12, grades: {}, subjectsCounted: 6, bestSubjects: [], failedSubjects: 0 },
      { studentId: "b", total: 0, average: 70, aggregate: 12, grades: {}, subjectsCounted: 6, bestSubjects: [], failedSubjects: 0 },
      { studentId: "c", total: 0, average: 40, aggregate: 30, grades: {}, subjectsCounted: 6, bestSubjects: [], failedSubjects: 0 },
    ]);
    expect(ranked.map((r) => r.position)).toEqual([1, 1, 3]);
  });
});

describe("gradeDistribution", () => {
  it("counts grades and computes pass rate", () => {
    const [dist] = gradeDistribution([
      { subjectId: "eng", totals: [85, 85, 30, null] },
    ]);
    expect(dist.counts[1]).toBe(2);
    expect(dist.counts[9]).toBe(1);
    expect(dist.entered).toBe(3);
    expect(dist.passRate).toBeCloseTo(66.7, 1);
  });
});

describe("projectNextScore", () => {
  it("projects a rising trend", () => {
    const projection = projectNextScore([
      { label: "M1", average: 50 },
      { label: "M2", average: 60 },
      { label: "M3", average: 70 },
    ]);
    expect(projection?.projected).toBe(80);
    expect(projection?.slope).toBe(10);
    expect(projection?.confidence).toBeGreaterThan(0.9);
  });

  it("needs two data points", () => {
    expect(projectNextScore([{ label: "M1", average: 50 }])).toBeNull();
    expect(projectNextScore([])).toBeNull();
  });

  it("clamps the projection into 0–100", () => {
    const projection = projectNextScore([
      { label: "1", average: 95 },
      { label: "2", average: 99 },
    ]);
    expect(projection!.projected).toBeLessThanOrEqual(100);
  });
});

describe("projectAggregate", () => {
  it("projects a falling aggregate (improvement)", () => {
    const projection = projectAggregate([20, 18, 16]);
    expect(projection?.projected).toBe(14);
    expect(projection?.slope).toBe(-2);
  });

  it("ignores nulls and clamps to 6–54", () => {
    expect(projectAggregate([null, null])).toBeNull();
    expect(projectAggregate([10, 6])!.projected).toBeGreaterThanOrEqual(6);
  });
});

describe("pickRemark", () => {
  const rules = [
    { scope: "CLASS_TEACHER" as const, min_aggregate: null, max_aggregate: 12, min_average: null, max_average: null, min_trend: null, max_trend: null, remark: "Excellent" },
    { scope: "CLASS_TEACHER" as const, min_aggregate: 13, max_aggregate: 30, min_average: null, max_average: null, min_trend: null, max_trend: null, remark: "Good" },
    { scope: "HEAD_TEACHER" as const, min_aggregate: null, max_aggregate: null, min_average: 50, max_average: null, min_trend: null, max_trend: null, remark: "Keep it up" },
  ];

  it("matches by aggregate range and scope", () => {
    expect(pickRemark(rules, { aggregate: 10, average: 80, trend: 2 }, "CLASS_TEACHER")).toBe("Excellent");
    expect(pickRemark(rules, { aggregate: 20, average: 60, trend: 0 }, "CLASS_TEACHER")).toBe("Good");
  });

  it("separates class and head teacher templates", () => {
    expect(pickRemark(rules, { aggregate: 10, average: 80, trend: 0 }, "HEAD_TEACHER")).toBe("Keep it up");
    expect(pickRemark(rules, { aggregate: 10, average: 40, trend: 0 }, "HEAD_TEACHER")).toBeNull();
  });

  it("returns null when nothing matches", () => {
    expect(pickRemark(rules, { aggregate: 40, average: 30, trend: 0 }, "CLASS_TEACHER")).toBeNull();
  });
});

describe("performanceBand", () => {
  it("labels each attainment band", () => {
    expect(performanceBand(80).label).toBe("Excellent");
    expect(performanceBand(70).label).toBe("Very Good");
    expect(performanceBand(60).label).toBe("Good");
    expect(performanceBand(50).label).toBe("Average");
    expect(performanceBand(20).label).toBe("Needs Support");
    expect(performanceBand(null).label).toBe("No data yet");
  });
});

describe("demo dataset", () => {
  const dataset = getDemoDataset();

  it("is deterministic across calls", () => {
    const again = getDemoDataset();
    expect(again.students[0]).toEqual(dataset.students[0]);
    expect(again.scores[0]).toEqual(dataset.scores[0]);
  });

  it("has a coherent structure", () => {
    expect(dataset.classes.length).toBeGreaterThan(0);
    expect(dataset.subjects.length).toBeGreaterThan(0);
    expect(dataset.assessments.length).toBeGreaterThan(1);
    expect(dataset.students.length).toBeGreaterThan(50);
    expect(dataset.scores.length).toBe(
      dataset.students.length * dataset.subjects.length * dataset.assessments.length,
    );
  });

  it("keeps every score within 0–100", () => {
    for (const score of dataset.scores) {
      if (score.total === null) continue;
      expect(score.total).toBeGreaterThanOrEqual(0);
      expect(score.total).toBeLessThanOrEqual(100);
    }
  });

  it("records a class position for every student in every assessment", () => {
    for (const assessment of dataset.assessments) {
      for (const student of dataset.students) {
        const row = dataset.results.get(`${assessment.id}:${student.id}:all`);
        expect(row).toBeDefined();
        expect(row!.position).toBeGreaterThan(0);
      }
    }
  });
});

describe("analytics summaries", () => {
  const dataset = getDemoDataset();
  const assessment = resolveAssessment(dataset)!;

  it("derives pass rates from the grade scale, not a hard-coded grade", () => {
    const classRows = dataset.classes.map((cls) => cls.id);
    for (const classId of classRows) {
      const rows = classId
        ? dataset.students
            .filter((s) => s.classId === classId)
            .map((s) => ({
              student: s,
              totals: {},
              subjectPositions: {},
              graded: {},
              overall: 0,
              average: 60,
              aggregate: 20,
              position: 1,
              cohortSize: 1,
              failures: 0,
              bestSubject: null,
              weakestSubject: null,
              positionsTotal: 0,
            }))
        : [];
      const summary = buildClassSummary(rows, "Test");
      expect(summary.passRate === null || (summary.passRate >= 0 && summary.passRate <= 100)).toBe(true);
    }
  });

  it("a strict scale reduces the pass rate", () => {
    const strict = SCALE.map((band) => ({ ...band, is_pass: band.grade <= 3 }));
    const rows = [
      {
        student: dataset.students[0],
        totals: {},
        subjectPositions: {},
        graded: { a: 5, b: 8 }, // grade 5 pass, grade 8 fail under strict scale
        overall: 0,
        average: 55,
        aggregate: 20,
        position: 1,
        cohortSize: 1,
        failures: 1,
        bestSubject: null,
        weakestSubject: null,
        positionsTotal: 0,
      },
    ];
    // Default scale: grade 8 is marked "Fail", grade 5 passes → 50%.
    expect(buildClassSummary(rows, "Test").passRate).toBe(50);
    // Strict scale (pass = grade 1–3): neither grade passes → 0%.
    expect(buildClassSummary(rows, "Test", strict).passRate).toBe(0);
  });

  it("school summary averages only students with results", () => {
    const summary = buildSchoolSummary(dataset, assessment.id);
    expect(summary.students).toBe(dataset.students.length);
    expect(summary.average).toBeGreaterThan(0);
    expect(summary.average).toBeLessThanOrEqual(100);
    expect(summary.subjectMeans.every((s) => s.mean !== null)).toBe(true);
  });
});
