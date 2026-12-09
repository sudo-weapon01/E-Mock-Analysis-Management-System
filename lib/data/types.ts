/** Shared shapes for the results data layer (real Supabase rows or demo data). */

export interface DatasetSchool {
  id: string;
  name: string;
  motto: string | null;
  headTeacherName: string | null;
  headTeacherSignature: string | null;
  schoolStamp: string | null;
  logo: string | null;
  address: string | null
  phone: string | null;
  email: string | null;
  region: string | null;
  district: string | null;
  scoreWeightClass: number;
  scoreWeightExam: number;
  bestNElectives: number;
}

export interface DatasetClass {
  id: string;
  name: string;
  level: number;
  classTeacherId: string | null;
  classTeacherName: string | null;
  studentCount: number;
}

export interface DatasetSubject {
  id: string;
  name: string;
  code: string | null;
  isCore: boolean;
  teacherName: string | null;
  /** 1.0 = average difficulty; lower = harder. Demo data only. */
  difficulty?: number;
}

export interface DatasetAssessment {
  id: string;
  name: string;
  type: "MOCK" | "SBA_TERMINAL";
  date: string | null;
  termName: string | null;
  yearName: string | null;
}

export interface DatasetStudent {
  id: string;
  code: string;
  firstName: string;
  lastName: string;
  fullName: string;
  gender: "M" | "F";
  classId: string | null;
  className: string | null;
  level: number | null;
  photoUrl: string | null;
  /** 0–100 baseline ability — demo data only, used to derive consistent scores. */
  ability?: number;
}

export interface DatasetScore {
  studentId: string;
  subjectId: string;
  assessmentId: string;
  classScore: number | null;
  examScore: number | null;
  total: number | null;
  isAbsent: boolean;
}

export interface ResultRow {
  studentId: string;
  assessmentId: string;
  /** Subject id, or "all" for the overall record. */
  subjectId: string;
  position: number | null;
  aggregate: number | null;
  average: number | null;
  classPosition: number | null;
  cohortSize: number | null;
}

export interface DatasetReportMeta {
  studentId: string;
  assessmentId: string;
  attendancePresent: number | null;
  attendanceTotal: number | null;
  conduct: string | null;
  attitude: string | null;
  interest: string | null;
  classTeacherRemark: string | null;
  headTeacherRemark: string | null;
  promotedTo: string | null;
}

export interface DatasetGradeBand {
  min_score: number;
  max_score: number;
  grade: number;
  remark: string;
  is_pass: boolean;
}

export interface DatasetRemarkRule {
  scope: "CLASS_TEACHER" | "HEAD_TEACHER";
  min_aggregate: number | null;
  max_aggregate: number | null;
  min_average: number | null;
  max_average: number | null;
  min_trend: number | null;
  max_trend: number | null;
  remark: string;
}

export interface Dataset {
  source: "live" | "demo";
  school: DatasetSchool;
  classes: DatasetClass[];
  subjects: DatasetSubject[];
  assessments: DatasetAssessment[];
  students: DatasetStudent[];
  scores: DatasetScore[];
  /** key: `${assessmentId}:${studentId}:${subjectId}` (subjectId "all" = overall). */
  results: Map<string, ResultRow>;
  reportMeta: DatasetReportMeta[];
  gradingScale: DatasetGradeBand[] | null;
  remarkRules: DatasetRemarkRule[];
}

export function resultKey(assessmentId: string, studentId: string, subjectId: string) {
  return `${assessmentId}:${studentId}:${subjectId}`;
}
