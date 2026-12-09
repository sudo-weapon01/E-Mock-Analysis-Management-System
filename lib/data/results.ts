import "server-only";
import { requireSession } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { getDemoDataset } from "@/lib/demo/dataset";
import {
  computeStudentResult,
  type GradeBand,
  type StudentResult,
} from "@/lib/computation/engine";
import type {
  Dataset,
  DatasetScore,
  DatasetStudent,
  ResultRow,
} from "@/lib/data/types";
import { resultKey } from "@/lib/data/types";

/**
 * Loads the results dataset for the signed-in user's school.
 *
 * Live data wins: if the school has students *and* at least one recorded
 * score we use the real rows. Otherwise we fall back to the deterministic
 * demo dataset so every analysis screen is explorable (and clearly labelled).
 */
export async function loadResultsDataset(): Promise<Dataset> {
  const { school } = await requireSession();
  if (!school) return getDemoDataset();

  const supabase = await createClient();

  const [studentsRes, classesRes, subjectsRes, classSubjectsRes, assessmentsRes, termsRes, yearsRes, scalesRes, remarksRes, profilesRes] =
    await Promise.all([
      supabase
        .from("students")
        .select("id, student_id, first_name, middle_name, last_name, gender, class_id, passport_photo, status")
        .eq("school_id", school.id)
        .eq("status", "ACTIVE")
        .order("last_name", { ascending: true }),
      supabase.from("classes").select("id, name, level, class_teacher_id").eq("school_id", school.id),
      supabase.from("subjects").select("id, name, code, type").eq("school_id", school.id),
      supabase.from("class_subjects").select("class_id, subject_id, subject_teacher_id").eq("school_id", school.id),
      supabase
        .from("assessments")
        .select("id, name, type, term_id, created_at")
        .eq("school_id", school.id)
        .order("created_at", { ascending: true }),
      supabase.from("terms").select("id, name, academic_year_id, is_current").eq("school_id", school.id),
      supabase.from("academic_years").select("id, name").eq("school_id", school.id),
      supabase.from("grading_scales").select("min_score, max_score, grade, remark, is_pass").eq("school_id", school.id),
      supabase
        .from("remark_templates")
        .select("scope, min_aggregate, max_aggregate, min_average, max_average, min_trend, max_trend, remark")
        .eq("school_id", school.id),
      supabase.from("profiles").select("id, full_name").eq("school_id", school.id),
    ]);

  const studentRows = studentsRes.data ?? [];
  const classRows = classesRes.data ?? [];
  const subjectRows = subjectsRes.data ?? [];

  // Empty school → demo dataset so the UI is never a wall of zeros.
  if (!studentRows.length || !subjectRows.length) return getDemoDataset();

  const assessmentRows = assessmentsRes.data ?? [];
  const assessmentIds = assessmentRows.map((a) => a.id);

  const scoresRes = assessmentIds.length
    ? await supabase
        .from("scores")
        .select("student_id, subject_id, assessment_id, class_score, exam_score, total_score, is_absent")
        .eq("school_id", school.id)
        .in("assessment_id", assessmentIds)
    : { data: [] as never[] };

  const scoreRows = scoresRes.data ?? [];
  if (!scoreRows.length) return getDemoDataset();

  const termById = new Map((termsRes.data ?? []).map((t) => [t.id, t]));
  const yearById = new Map((yearsRes.data ?? []).map((y) => [y.id, y]));
  const classById = new Map(classRows.map((c) => [c.id, c]));
  const profileById = new Map((profilesRes.data ?? []).map((p) => [p.id, p]));
  const classSubjectTeacher = new Map(
    (classSubjectsRes.data ?? []).map((cs) => [`${cs.class_id}:${cs.subject_id}`, cs.subject_teacher_id]),
  );

  const students: DatasetStudent[] = studentRows.map((s) => {
    const cls = s.class_id ? classById.get(s.class_id) : null;
    return {
      id: s.id,
      code: s.student_id,
      firstName: s.first_name,
      lastName: s.last_name,
      fullName: [s.first_name, s.middle_name, s.last_name].filter(Boolean).join(" "),
      gender: s.gender as "M" | "F",
      classId: s.class_id,
      className: cls?.name ?? null,
      level: cls?.level ?? null,
      photoUrl: s.passport_photo,
    };
  });

  const scores: DatasetScore[] = scoreRows.map((row) => ({
    studentId: row.student_id,
    subjectId: row.subject_id,
    assessmentId: row.assessment_id,
    classScore: row.class_score === null ? null : Number(row.class_score),
    examScore: row.exam_score === null ? null : Number(row.exam_score),
    total: row.total_score === null ? null : Number(row.total_score),
    isAbsent: row.is_absent,
  }));

  const gradingScale = (scalesRes.data ?? []).length
    ? (scalesRes.data as GradeBand[]).map((b) => ({
        ...b,
        min_score: Number(b.min_score),
        max_score: Number(b.max_score),
      }))
    : null;

  // ---- Derive positions / aggregates (not stored by the entry screens yet) --
  const scoreIndex = new Map<string, DatasetScore>();
  for (const s of scores) scoreIndex.set(`${s.assessmentId}:${s.studentId}:${s.subjectId}`, s);

  const results = new Map<string, ResultRow>();
  const classes = classRows.map((c) => ({
    id: c.id,
    name: c.name,
    level: c.level,
    classTeacherId: c.class_teacher_id,
    classTeacherName: c.class_teacher_id ? (profileById.get(c.class_teacher_id)?.full_name ?? null) : null,
    studentCount: students.filter((s) => s.classId === c.id).length,
  }));

  const subjects = subjectRows.map((s) => ({
    id: s.id,
    name: s.name,
    code: s.code,
    isCore: s.type === "CORE",
    teacherName: (() => {
      const teacherId = classRows
        .map((c) => classSubjectTeacher.get(`${c.id}:${s.id}`))
        .find(Boolean);
      return teacherId ? (profileById.get(teacherId)?.full_name ?? null) : null;
    })(),
  }));

  const subjectById = new Map(subjects.map((s) => [s.id, s]));

  for (const assessment of assessmentRows) {
    for (const cls of classes) {
      const classStudents = students.filter((s) => s.classId === cls.id);
      if (!classStudents.length) continue;

      // Subject positions
      for (const subject of subjects) {
        const entries = classStudents
          .map((student) => ({
            student,
            total: scoreIndex.get(`${assessment.id}:${student.id}:${subject.id}`)?.total ?? null,
          }))
          .filter((e): e is { student: DatasetStudent; total: number } => e.total !== null)
          .sort((a, b) => b.total - a.total);

        let lastTotal: number | null = null;
        let lastPos = 0;
        entries.forEach((entry, index) => {
          const pos = entry.total === lastTotal ? lastPos : index + 1;
          lastTotal = entry.total;
          lastPos = pos;
          results.set(resultKey(assessment.id, entry.student.id, subject.id), {
            studentId: entry.student.id,
            assessmentId: assessment.id,
            subjectId: subject.id,
            position: pos,
            aggregate: null,
            average: null,
            classPosition: null,
            cohortSize: classStudents.length,
          });
        });
      }

      // Overall aggregates + class positions
      const computed: StudentResult[] = classStudents.map((student) =>
        computeStudentResult(
          student.id,
          subjects.map((subject) => {
            const row = scoreIndex.get(`${assessment.id}:${student.id}:${subject.id}`);
            return {
              subjectId: subject.id,
              subjectName: subjectById.get(subject.id)?.name ?? "",
              isCore: subjectById.get(subject.id)?.isCore ?? true,
              total: row?.total ?? null,
              isAbsent: row?.isAbsent ?? false,
            };
          }),
          gradingScale ?? undefined,
          school.best_n_electives,
        ),
      );

      const ranked = [...computed].sort((a, b) => {
        const aAgg = a.aggregate ?? 999;
        const bAgg = b.aggregate ?? 999;
        if (aAgg !== bAgg) return aAgg - bAgg;
        return (b.average ?? -1) - (a.average ?? -1);
      });

      let lastKey: string | null = null;
      let lastPos = 0;
      ranked.forEach((r, index) => {
        const key = `${r.aggregate ?? "x"}|${r.average ?? "x"}`;
        const pos = key === lastKey ? lastPos : index + 1;
        lastKey = key;
        lastPos = pos;
        results.set(resultKey(assessment.id, r.studentId, "all"), {
          studentId: r.studentId,
          assessmentId: assessment.id,
          subjectId: "all",
          position: pos,
          aggregate: r.aggregate,
          average: r.average,
          classPosition: pos,
          cohortSize: classStudents.length,
        });
      });
    }
  }

  const termByIdFull = termById;
  const assessments = assessmentRows.map((a) => {
    const term = termByIdFull.get(a.term_id);
    return {
      id: a.id,
      name: a.name,
      type: a.type as "MOCK" | "SBA_TERMINAL",
      date: a.created_at,
      termName: term?.name ?? null,
      yearName: term ? (yearById.get(term.academic_year_id)?.name ?? null) : null,
    };
  });

  const reportMetaRes = await supabase
    .from("report_meta")
    .select(
      "student_id, assessment_id, attendance_present, attendance_total, conduct, attitude, interest, class_teacher_remark, head_teacher_remark, promoted_to",
    )
    .eq("school_id", school.id);

  return {
    source: "live",
    school: {
      id: school.id,
      name: school.name,
      motto: school.motto,
      headTeacherName: school.head_teacher_name,
      headTeacherSignature: school.head_teacher_signature,
      schoolStamp: school.school_stamp,
      logo: school.logo,
      address: school.address,
      phone: school.phone,
      email: school.email,
      region: school.region,
      district: school.district,
      scoreWeightClass: Number(school.score_weight_class),
      scoreWeightExam: Number(school.score_weight_exam),
      bestNElectives: school.best_n_electives,
    },
    classes,
    subjects,
    assessments,
    students,
    scores,
    results,
    reportMeta: (reportMetaRes.data ?? []).map((m) => ({
      studentId: m.student_id,
      assessmentId: m.assessment_id,
      attendancePresent: m.attendance_present,
      attendanceTotal: m.attendance_total,
      conduct: m.conduct,
      attitude: m.attitude,
      interest: m.interest,
      classTeacherRemark: m.class_teacher_remark,
      headTeacherRemark: m.head_teacher_remark,
      promotedTo: m.promoted_to,
    })),
    gradingScale,
    remarkRules: (remarksRes.data ?? []) as Dataset["remarkRules"],
  };
}
