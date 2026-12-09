/**
 * Result computation engine (flyer features: automatic result computation,
 * raw score / aggregate / subject rankings, grades analysis).
 *
 * Everything here is a pure function so it can be unit-tested without a
 * database and reused on the server (pages / server actions), in the browser
 * (live recalculation while typing) and in PDF/Excel exports.
 */

export type Gender = "M" | "F";

export interface GradeBand {
  min_score: number;
  max_score: number;
  grade: number;
  remark: string;
  is_pass: boolean;
}

/** Ghana Basic School / BECE-style default scale (used when a school has none). */
export const DEFAULT_GRADE_SCALE: GradeBand[] = [
  { min_score: 80, max_score: 100, grade: 1, remark: "Excellent", is_pass: true },
  { min_score: 70, max_score: 79.99, grade: 2, remark: "Very Good", is_pass: true },
  { min_score: 65, max_score: 69.99, grade: 3, remark: "Good", is_pass: true },
  { min_score: 60, max_score: 64.99, grade: 4, remark: "Credit", is_pass: true },
  { min_score: 55, max_score: 59.99, grade: 5, remark: "Credit", is_pass: true },
  { min_score: 50, max_score: 54.99, grade: 6, remark: "Pass", is_pass: true },
  { min_score: 45, max_score: 49.99, grade: 7, remark: "Weak Pass", is_pass: true },
  { min_score: 40, max_score: 44.99, grade: 8, remark: "Fail", is_pass: false },
  { min_score: 0, max_score: 39.99, grade: 9, remark: "Fail", is_pass: false },
];

export const GRADE_COLOURS: Record<number, string> = {
  1: "#059669",
  2: "#10b981",
  3: "#22c55e",
  4: "#84cc16",
  5: "#eab308",
  6: "#f59e0b",
  7: "#f97316",
  8: "#ef4444",
  9: "#b91c1c",
};

export const PERFORMANCE_BANDS = [
  { min: 75, label: "Excellent", colour: "#059669" },
  { min: 65, label: "Very Good", colour: "#10b981" },
  { min: 55, label: "Good", colour: "#eab308" },
  { min: 45, label: "Average", colour: "#f97316" },
  { min: -Infinity, label: "Needs Support", colour: "#ef4444" },
] as const;

export function performanceBand(average: number | null): { label: string; colour: string } {
  if (average === null || Number.isNaN(average)) {
    return { label: "No data yet", colour: "#94a3b8" };
  }
  const band = PERFORMANCE_BANDS.find((b) => average >= b.min)!;
  return { label: band.label, colour: band.colour };
}

const round = (n: number, dp = 2) => Math.round(n * 10 ** dp) / 10 ** dp;

/** Total = class score × weight% + exam score × weight%. */
export function computeTotal(
  classScore: number | null | undefined,
  examScore: number | null | undefined,
  classWeight = 30,
  examWeight = 70,
): number | null {
  if (classScore === null || classScore === undefined) return null;
  if (examScore === null || examScore === undefined) return null;
  const total = (classScore * classWeight) / 100 + (examScore * examWeight) / 100;
  return round(Math.min(100, Math.max(0, total)));
}

/** Roll paper components (e.g. Paper 1 / Paper 2) into one percentage. */
export function computeComponentScore(
  components: { max_mark: number; mark: number | null }[],
): number | null {
  const usable = components.filter((c) => c.mark !== null && c.max_mark > 0);
  if (!usable.length) return null;
  const totalMax = usable.reduce((sum, c) => sum + c.max_mark, 0);
  const totalMark = usable.reduce((sum, c) => sum + (c.mark ?? 0), 0);
  return round((totalMark / totalMax) * 100);
}

export function gradeFor(
  total: number | null,
  scale: GradeBand[] = DEFAULT_GRADE_SCALE,
): GradeBand | null {
  if (total === null || total === undefined || Number.isNaN(total)) return null;
  const ordered = [...scale].sort((a, b) => b.min_score - a.min_score);
  return (
    ordered.find((b) => total >= b.min_score && total <= b.max_score) ??
    ordered.find((b) => total >= b.min_score) ??
    null
  );
}

/**
 * Competition ranking ("1224"): tied values share a position, the next value
 * skips the gap. Higher score = better position.
 */
export function rankPositions(values: (number | null)[]): (number | null)[] {
  const indexed = values
    .map((v, i) => ({ v, i }))
    .filter((x): x is { v: number; i: number } => x.v !== null && !Number.isNaN(x.v))
    .sort((a, b) => b.v - a.v);

  const positions: (number | null)[] = values.map(() => null);
  let lastValue: number | null = null;
  let lastPosition = 0;

  indexed.forEach((item, index) => {
    if (lastValue !== null && item.v === lastValue) {
      positions[item.i] = lastPosition;
    } else {
      lastPosition = index + 1;
      positions[item.i] = lastPosition;
      lastValue = item.v;
    }
  });

  return positions;
}

/** Descriptive statistics used by the Analysis module. */
export function describe(values: number[]) {
  const clean = values.filter((v) => Number.isFinite(v));
  if (!clean.length) {
    return { count: 0, mean: null, median: null, sd: null, min: null, max: null };
  }
  const sorted = [...clean].sort((a, b) => a - b);
  const mean = clean.reduce((a, b) => a + b, 0) / clean.length;
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  const variance = clean.reduce((a, b) => a + (b - mean) ** 2, 0) / clean.length;
  return {
    count: clean.length,
    mean: round(mean),
    median: round(median),
    sd: round(Math.sqrt(variance)),
    min: round(sorted[0]),
    max: round(sorted[sorted.length - 1]),
  };
}

export interface SubjectResultInput {
  subjectId: string;
  subjectName: string;
  isCore: boolean;
  total: number | null;
  /** Position within the subject (1 = best). */
  subjectPosition?: number | null;
  classScore?: number | null;
  examScore?: number | null;
  isAbsent?: boolean;
}

export interface StudentResult {
  studentId: string;
  total: number;
  average: number | null;
  aggregate: number | null;
  grades: Record<string, number>;
  subjectsCounted: number;
  bestSubjects: string[];
  failedSubjects: number;
}

/**
 * Aggregate rule (BECE style): sum the grade of every core subject plus the
 * best N elective grades. Lower aggregate = better. Missing scores count as
 * the worst grade (9) so an incomplete record never flatters a student.
 */
export function computeStudentResult(
  studentId: string,
  subjects: SubjectResultInput[],
  scale: GradeBand[] = DEFAULT_GRADE_SCALE,
  bestNElectives = 2,
): StudentResult {
  const grades: Record<string, number> = {};
  const scored = subjects.filter((s) => s.total !== null && !s.isAbsent);

  for (const s of scored) {
    const band = gradeFor(s.total, scale);
    if (band) grades[s.subjectId] = band.grade;
  }

  const totals = scored.map((s) => s.total as number);
  const average = totals.length ? round(totals.reduce((a, b) => a + b, 0) / totals.length) : null;

  const coreGrades = scored.filter((s) => s.isCore).map((s) => grades[s.subjectId] ?? 9);
  const electiveGrades = scored
    .filter((s) => !s.isCore)
    .map((s) => ({ id: s.subjectId, name: s.subjectName, grade: grades[s.subjectId] ?? 9 }))
    .sort((a, b) => a.grade - b.grade);

  const bestElectives = electiveGrades.slice(0, Math.max(0, bestNElectives));
  const aggregate =
    coreGrades.length === 0 && bestElectives.length === 0
      ? null
      : coreGrades.reduce((a, b) => a + b, 0) +
        bestElectives.reduce((a, b) => a + b.grade, 0);

  const failedSubjects = scored.filter((s) => {
    const band = gradeFor(s.total, scale);
    return band ? !band.is_pass : false;
  }).length;

  return {
    studentId,
    total: round(totals.reduce((a, b) => a + b, 0)),
    average,
    aggregate,
    grades,
    subjectsCounted: scored.length,
    bestSubjects: bestElectives.map((e) => e.name),
    failedSubjects,
  };
}

/** Rank a cohort by aggregate (ascending) then average (descending). */
export function rankStudentResults(results: StudentResult[]) {
  const keyed = [...results].sort((a, b) => {
    const aAgg = a.aggregate ?? Number.POSITIVE_INFINITY;
    const bAgg = b.aggregate ?? Number.POSITIVE_INFINITY;
    if (aAgg !== bAgg) return aAgg - bAgg;
    return (b.average ?? -1) - (a.average ?? -1);
  });

  let lastKey: string | null = null;
  let lastPosition = 0;
  return keyed.map((result, index) => {
    const key = `${result.aggregate ?? "x"}|${result.average ?? "x"}`;
    const position = key === lastKey ? lastPosition : index + 1;
    lastKey = key;
    lastPosition = position;
    return { ...result, position };
  });
}

/** Grade distribution matrix used by the chart and the analysis table. */
export function gradeDistribution(
  subjectTotals: { subjectId: string; totals: (number | null)[] }[],
  scale: GradeBand[] = DEFAULT_GRADE_SCALE,
) {
  return subjectTotals.map(({ subjectId, totals }) => {
    const counts: Record<number, number> = {};
    let passed = 0;
    let entered = 0;
    for (const total of totals) {
      if (total === null) continue;
      entered += 1;
      const band = gradeFor(total, scale);
      if (!band) continue;
      counts[band.grade] = (counts[band.grade] ?? 0) + 1;
      if (band.is_pass) passed += 1;
    }
    return {
      subjectId,
      counts,
      entered,
      passRate: entered ? round((passed / entered) * 100, 1) : null,
    };
  });
}

/** Simple linear-regression projection from a student's assessment history. */
export function projectNextScore(history: { label: string; average: number | null }[]) {
  const points = history
    .map((h, i) => ({ x: i, y: h.average }))
    .filter((p): p is { x: number; y: number } => p.y !== null);
  if (points.length < 2) return null;

  const n = points.length;
  const sumX = points.reduce((a, p) => a + p.x, 0);
  const sumY = points.reduce((a, p) => a + p.y, 0);
  const sumXY = points.reduce((a, p) => a + p.x * p.y, 0);
  const sumXX = points.reduce((a, p) => a + p.x * p.x, 0);
  const denominator = n * sumXX - sumX ** 2;
  if (denominator === 0) return null;

  const slope = (n * sumXY - sumX * sumY) / denominator;
  const intercept = (sumY - slope * sumX) / n;
  const projected = Math.min(100, Math.max(0, intercept + slope * n));

  // Confidence falls as the scatter around the line grows.
  const residuals = points.map((p) => p.y - (intercept + slope * p.x));
  const rmse = Math.sqrt(residuals.reduce((a, r) => a + r * r, 0) / n);
  const confidence = Math.max(0.35, Math.min(0.95, 0.95 - rmse / 60));

  return {
    projected: round(projected),
    slope: round(slope),
    confidence: round(confidence, 2),
  };
}

/** Projected BECE aggregate from a trend of aggregates (lower is better). */
export function projectAggregate(history: (number | null)[]) {
  const points = history
    .map((y, x) => ({ x, y }))
    .filter((p): p is { x: number; y: number } => p.y !== null);
  if (points.length < 2) return null;
  const n = points.length;
  const sumX = points.reduce((a, p) => a + p.x, 0);
  const sumY = points.reduce((a, p) => a + p.y, 0);
  const sumXY = points.reduce((a, p) => a + p.x * p.y, 0);
  const sumXX = points.reduce((a, p) => a + p.x * p.x, 0);
  const denominator = n * sumXX - sumX ** 2;
  if (denominator === 0) return null;
  const slope = (n * sumXY - sumX * sumY) / denominator;
  const intercept = (sumY - slope * sumX) / n;
  const projected = intercept + slope * n;
  return { projected: Math.round(Math.min(54, Math.max(6, projected))), slope: round(slope) };
}

export interface RemarkRule {
  scope: "CLASS_TEACHER" | "HEAD_TEACHER";
  min_aggregate: number | null;
  max_aggregate: number | null;
  min_average: number | null;
  max_average: number | null;
  min_trend: number | null;
  max_trend: number | null;
  remark: string;
}

/**
 * Pick the first template that matches the student's aggregate / average /
 * trend. Templates are ordered by the caller (see `sortRemarkRules`).
 */
export function pickRemark(
  rules: RemarkRule[],
  input: { aggregate: number | null; average: number | null; trend: number | null },
  scope: "CLASS_TEACHER" | "HEAD_TEACHER",
): string | null {
  const within = (value: number | null, min: number | null, max: number | null) => {
    if (min === null && max === null) return true;
    if (value === null) return false;
    if (min !== null && value < min) return false;
    if (max !== null && value > max) return false;
    return true;
  };

  const match = rules.find(
    (r) =>
      r.scope === scope &&
      within(input.aggregate, r.min_aggregate, r.max_aggregate) &&
      within(input.average, r.min_average, r.max_average) &&
      within(input.trend, r.min_trend, r.max_trend),
  );
  return match?.remark ?? null;
}
