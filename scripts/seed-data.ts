/**
 * Demo data generator used by `npm run seed` (scripts/seed.ts).
 *
 * Creates the full demo dataset through the service-role API so a single
 * command prepares a fresh Supabase project: 2 schools (proving tenant
 * isolation), academic year + terms, 3 classes per school, 9 subjects,
 * students, 3 mock assessments, score sheets in a mix of approval states,
 * realistic scores with grades and subject positions, report meta,
 * verification codes, grading scales, remark templates and an announcement.
 *
 * Idempotent: if the first demo school already has students, nothing is
 * inserted and the existing data is kept.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../lib/supabase/database.types";

type DB = SupabaseClient<Database>;
type Tables = Database["public"]["Tables"];

export const SCHOOL_A = "11111111-1111-4111-8111-111111111111";
export const SCHOOL_B = "22222222-2222-4222-8222-222222222222";

const CHUNK = 400;

/** Deterministic pseudo-random hash (mirrors Postgres hashtext usage in seed.sql). */
function hash(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

function gradeFor(total: number): { grade: number; remark: string } {
  if (total >= 80) return { grade: 1, remark: "Highest" };
  if (total >= 70) return { grade: 2, remark: "Higher" };
  if (total >= 60) return { grade: 3, remark: "High" };
  if (total >= 55) return { grade: 4, remark: "High Average" };
  if (total >= 50) return { grade: 5, remark: "Average" };
  if (total >= 45) return { grade: 6, remark: "Low Average" };
  if (total >= 40) return { grade: 7, remark: "Low" };
  if (total >= 35) return { grade: 8, remark: "Lower" };
  return { grade: 9, remark: "Lowest" };
}

async function upsert<T>(
  rows: T[],
  run: (chunk: T[]) => PromiseLike<{ error: { message: string } | null }>,
  label: string,
) {
  for (let i = 0; i < rows.length; i += CHUNK) {
    const { error } = await run(rows.slice(i, i + CHUNK));
    if (error) throw new Error(`${label} failed: ${error.message}`);
  }
}

const FIRST_NAMES = [
  "Kwame", "Kofi", "Ama", "Abena", "Kojo", "Yaw", "Akua", "Adwoa", "Fiifi", "Esi",
  "Nana", "Kwabena", "Afua", "Naa", "Selorm", "Tetteh", "Mensah", "Owusu", "Asante", "Boateng",
  "Mensimah", "Priscilla", "Nkrumah", "Osei", "Quartey", "Anku", "Lartey", "Nettey", "Tagoe", "Amoah",
  "Darko", "Frimpong", "Oppong", "Yeboah", "Bonsu", "Duah", "Antwi", "Sarpong", "Bediako", "Addo",
];

const LAST_NAMES = [
  "Mensah", "Osei", "Asante", "Boateng", "Owusu", "Kumasi", "Tetteh", "Amoah", "Darko", "Frimpong",
  "Oppong", "Yeboah", "Bonsu", "Duah", "Antwi", "Sarpong", "Bediako", "Addo", "Lartey", "Quartey",
  "Anku", "Nettey", "Tagoe", "Appiah", "Baidoo", "Cudjoe", "Dankwah", "Eshun", "Fosu", "Gyamfi",
  "Hayford", "Iddrisu", "Jectey", "Kyei", "Mireku", "Nartey", "Opoku", "Poku", "Quarshie", "Tutu",
];

const SUBJECTS = [
  ["English Language", "ENG", "CORE"],
  ["Mathematics", "MTH", "CORE"],
  ["Integrated Science", "SCI", "CORE"],
  ["Social Studies", "SST", "CORE"],
  ["Information & Communication Technology", "ICT", "ELECTIVE"],
  ["French", "FRE", "ELECTIVE"],
  ["Ghanaian Language", "GHL", "ELECTIVE"],
  ["Creative Arts", "CRT", "ELECTIVE"],
  ["Religious Education", "RME", "ELECTIVE"],
] as const;

const CLASS_NAMES = ["JHS 3A", "JHS 3B", "JHS 3C"] as const;
const STUDENTS_PER_CLASS = 40;

const SCHOOL_ROWS: Tables["schools"]["Insert"][] = [
  {
    id: SCHOOL_A,
    name: "Glory JHS",
    motto: "Education for Discipline",
    address: "12 Independence Avenue, Accra",
    phone: "+233 20 000 0001",
    email: "info@gloryjhs.edu.gh",
    region: "Greater Accra",
    district: "Accra Metro",
    status: "ACTIVE",
    setup_step: 7,
    setup_completed_at: new Date(Date.now() - 150 * 86400000).toISOString(),
    joined_at: new Date(Date.now() - 180 * 86400000).toISOString(),
  },
  {
    id: SCHOOL_B,
    name: "Hope Academy JHS",
    motto: "Knowledge is Light",
    address: "45 School Road, Kumasi",
    phone: "+233 20 000 0002",
    email: "info@hopejhs.edu.gh",
    region: "Ashanti",
    district: "Kumasi Metro",
    status: "ACTIVE",
    setup_step: 3,
    joined_at: new Date(Date.now() - 60 * 86400000).toISOString(),
  },
];

const GRADING_BANDS: Array<{ min: number; max: number; grade: number; remark: string; pass: boolean }> = [
  { min: 0, max: 34, grade: 9, remark: "Lowest", pass: false },
  { min: 35, max: 39, grade: 8, remark: "Lower", pass: false },
  { min: 40, max: 44, grade: 7, remark: "Low", pass: false },
  { min: 45, max: 49, grade: 6, remark: "Low Average", pass: true },
  { min: 50, max: 54, grade: 5, remark: "Average", pass: true },
  { min: 55, max: 59, grade: 4, remark: "High Average", pass: true },
  { min: 60, max: 69, grade: 3, remark: "High", pass: true },
  { min: 70, max: 79, grade: 2, remark: "Higher", pass: true },
  { min: 80, max: 100, grade: 1, remark: "Highest", pass: true },
];

const TERMS = [
  { name: "Term 1", start: "2026-09-01", end: "2026-12-12", next: "2027-01-06", current: true },
  { name: "Term 2", start: "2027-01-06", end: "2027-04-10", next: "2027-05-04", current: false },
  { name: "Term 3", start: "2027-05-04", end: "2027-07-31", next: null, current: false },
];

const REMARK_TEMPLATES: Array<{ scope: "CLASS_TEACHER" | "HEAD_TEACHER"; min: number; max: number; remark: string }> = [
  { scope: "CLASS_TEACHER", min: 6, max: 12, remark: "Excellent performance — keep it up!" },
  { scope: "CLASS_TEACHER", min: 6, max: 12, remark: "A wonderful effort; you should be proud of this result." },
  { scope: "CLASS_TEACHER", min: 13, max: 20, remark: "Good work. With a little more effort you can do even better." },
  { scope: "CLASS_TEACHER", min: 13, max: 20, remark: "Steady progress. Focus on your weakest subject next term." },
  { scope: "CLASS_TEACHER", min: 21, max: 30, remark: "Fair performance. Greater discipline in study habits is needed." },
  { scope: "CLASS_TEACHER", min: 21, max: 30, remark: "You can do better — prepare more thoroughly for tests." },
  { scope: "CLASS_TEACHER", min: 31, max: 54, remark: "Disappointing. Please meet your teachers for extra support." },
  { scope: "HEAD_TEACHER", min: 6, max: 12, remark: "A stellar performance. Congratulations to student and parents." },
  { scope: "HEAD_TEACHER", min: 13, max: 20, remark: "Well done. Continue in this vein of steady improvement." },
  { scope: "HEAD_TEACHER", min: 21, max: 30, remark: "Moderate performance — more regular study is required." },
  { scope: "HEAD_TEACHER", min: 31, max: 54, remark: "Serious attention needed. Let us work together to improve." },
];

export async function demoDataExists(db: DB): Promise<boolean> {
  const { count } = await db
    .from("students")
    .select("id", { count: "exact", head: true })
    .eq("school_id", SCHOOL_A);
  return (count ?? 0) > 0;
}

export async function seedDemoData(db: DB): Promise<void> {
  if (await demoDataExists(db)) {
    console.log("→ Demo school data already present — skipping (kept existing rows).");
    return;
  }

  console.log("→ Creating demo schools and academic structure…");

  // Schools -----------------------------------------------------------------
  {
    const { error } = await db.from("schools").upsert(SCHOOL_ROWS, { onConflict: "id" });
    if (error) throw new Error(`Schools failed: ${error.message}`);
  }

  const schoolIds = [SCHOOL_A, SCHOOL_B];

  // Grading scales ----------------------------------------------------------
  const scales: Tables["grading_scales"]["Insert"][] = schoolIds.flatMap((schoolId) =>
    GRADING_BANDS.map((band) => ({
      school_id: schoolId,
      min_score: band.min,
      max_score: band.max,
      grade: band.grade,
      remark: band.remark,
      is_pass: band.pass,
    })),
  );
  await upsert(scales, (rows) => db.from("grading_scales").upsert(rows, { onConflict: "school_id,min_score" }), "Grading scales");

  // Academic year + terms ---------------------------------------------------
  const yearRows: Tables["academic_years"]["Insert"][] = schoolIds.map((schoolId) => ({
    school_id: schoolId,
    name: "2026/2027",
    start_date: "2026-09-01",
    end_date: "2027-07-31",
    is_current: true,
  }));
  {
    const { error } = await db.from("academic_years").upsert(yearRows, { onConflict: "school_id,name" });
    if (error) throw new Error(`Academic years failed: ${error.message}`);
  }

  const { data: years, error: yearError } = await db
    .from("academic_years")
    .select("id, school_id, name")
    .in("school_id", schoolIds)
    .eq("name", "2026/2027");
  if (yearError || !years?.length) throw new Error(`Academic year lookup failed: ${yearError?.message ?? "none found"}`);

  const yearBySchool = new Map(years.map((year) => [year.school_id, year.id]));

  const termRows: Tables["terms"]["Insert"][] = schoolIds.flatMap((schoolId) =>
    TERMS.map((term) => ({
      school_id: schoolId,
      academic_year_id: yearBySchool.get(schoolId)!,
      name: term.name,
      start_date: term.start,
      end_date: term.end,
      next_term_begins: term.next,
      is_current: term.current,
    })),
  );
  {
    const { error } = await db.from("terms").upsert(termRows, { onConflict: "school_id,academic_year_id,name" });
    if (error) throw new Error(`Terms failed: ${error.message}`);
  }

  // Classes -----------------------------------------------------------------
  const classRows: Tables["classes"]["Insert"][] = schoolIds.flatMap((schoolId) =>
    CLASS_NAMES.map((name) => ({ school_id: schoolId, name, level: 3 })),
  );
  {
    const { error } = await db.from("classes").upsert(classRows, { onConflict: "school_id,name" });
    if (error) throw new Error(`Classes failed: ${error.message}`);
  }

  // Subjects ----------------------------------------------------------------
  const subjectRows: Tables["subjects"]["Insert"][] = schoolIds.flatMap((schoolId) =>
    SUBJECTS.map(([name, code, type]) => ({ school_id: schoolId, name, code, type })),
  );
  {
    const { error } = await db.from("subjects").upsert(subjectRows, { onConflict: "school_id,name" });
    if (error) throw new Error(`Subjects failed: ${error.message}`);
  }

  const { data: classes } = await db
    .from("classes")
    .select("id, school_id, name")
    .in("school_id", schoolIds);
  const { data: subjects } = await db
    .from("subjects")
    .select("id, school_id, name, type")
    .in("school_id", schoolIds);
  if (!classes?.length || !subjects?.length) throw new Error("Classes or subjects missing after insert.");

  // Class ↔ subject assignments --------------------------------------------
  const classSubjectRows: Tables["class_subjects"]["Insert"][] = classes.flatMap((cls) =>
    (subjects ?? [])
      .filter((subject) => subject.school_id === cls.school_id)
      .map((subject) => ({ school_id: cls.school_id, class_id: cls.id, subject_id: subject.id })),
  );
  await upsert(
    classSubjectRows,
    (rows) => db.from("class_subjects").upsert(rows, { onConflict: "class_id,subject_id" }),
    "Class subjects",
  );

  // Students ----------------------------------------------------------------
  console.log(`→ Creating ${classes.length * STUDENTS_PER_CLASS} demo students…`);
  const studentRows: Tables["students"]["Insert"][] = [];
  for (const schoolId of schoolIds) {
    const schoolClasses = classes
      .filter((cls) => cls.school_id === schoolId)
      .sort((a, b) => a.name.localeCompare(b.name));
    let counter = 0;
    for (const cls of schoolClasses) {
      for (let n = 1; n <= STUDENTS_PER_CLASS; n++) {
        counter++;
        const first = FIRST_NAMES[(n * 7 + cls.name.length) % FIRST_NAMES.length];
        const last = LAST_NAMES[(n * 13 + cls.name.length) % LAST_NAMES.length];
        studentRows.push({
          school_id: schoolId,
          student_id: `STU-2026-${String(counter).padStart(4, "0")}`,
          first_name: first,
          last_name: last,
          gender: n % 2 === 0 ? "F" : "M",
          date_of_birth: new Date(Date.UTC(2011, 0, 1) + ((n * 17) % 400) * 86400000)
            .toISOString()
            .slice(0, 10),
          class_id: cls.id,
          guardian_name: `Mr/Mrs ${last}`,
          guardian_phone: `02${String((n * 7919) % 90000000 + 10000000).padStart(8, "0")}`,
          status: "ACTIVE",
        });
      }
    }
  }
  await upsert(
    studentRows,
    (rows) => db.from("students").upsert(rows, { onConflict: "school_id,student_id" }),
    "Students",
  );

  const { data: students } = await db
    .from("students")
    .select("id, school_id, class_id, student_id, first_name, last_name")
    .in("school_id", schoolIds);
  if (!students?.length) throw new Error("Students missing after insert.");

  // Assessments -------------------------------------------------------------
  const { data: terms } = await db
    .from("terms")
    .select("id, school_id, name, is_current")
    .in("school_id", schoolIds)
    .eq("is_current", true);
  if (!terms?.length) throw new Error("Current term missing.");

  const assessmentRows: Tables["assessments"]["Insert"][] = [];
  const ASSESSMENTS = [
    { name: "Mock 1", offsetDays: -10 },
    { name: "Mock 2", offsetDays: 10 },
    { name: "Mock 3", offsetDays: 45 },
  ];
  for (const term of terms) {
    for (const assessment of ASSESSMENTS) {
      assessmentRows.push({
        school_id: term.school_id,
        term_id: term.id,
        type: "MOCK",
        name: assessment.name,
        score_entry_deadline: new Date(Date.now() + assessment.offsetDays * 86400000).toISOString(),
      });
    }
  }
  {
    const { error } = await db
      .from("assessments")
      .upsert(assessmentRows, { onConflict: "school_id,term_id,name" });
    if (error) throw new Error(`Assessments failed: ${error.message}`);
  }

  const { data: assessments } = await db
    .from("assessments")
    .select("id, school_id, name")
    .in("school_id", schoolIds);
  if (!assessments?.length) throw new Error("Assessments missing after insert.");

  // Paper components on Mock 2 for English & Mathematics --------------------
  const paperRows: Tables["paper_components"]["Insert"][] = [];
  for (const assessment of assessments.filter((a) => a.name === "Mock 2")) {
    for (const subject of (subjects ?? []).filter(
      (s) => s.school_id === assessment.school_id && ["English Language", "Mathematics"].includes(s.name),
    )) {
      paperRows.push(
        {
          school_id: assessment.school_id,
          assessment_id: assessment.id,
          subject_id: subject.id,
          name: "Paper 1 – Objective",
          max_mark: 40,
          order: 1,
        },
        {
          school_id: assessment.school_id,
          assessment_id: assessment.id,
          subject_id: subject.id,
          name: "Paper 2 – Theory",
          max_mark: 60,
          order: 2,
        },
      );
    }
  }
  {
    const { error } = await db
      .from("paper_components")
      .upsert(paperRows, { onConflict: "school_id,assessment_id,subject_id,name" });
    if (error) throw new Error(`Paper components failed: ${error.message}`);
  }

  // Score sheets ------------------------------------------------------------
  const sheetRows: Tables["score_sheets"]["Insert"][] = [];
  for (const cls of classes) {
    for (const assessment of assessments.filter((a) => a.school_id === cls.school_id)) {
      for (const subject of (subjects ?? []).filter((s) => s.school_id === cls.school_id)) {
        let status: "DRAFT" | "SUBMITTED" | "APPROVED" | "RETURNED" = "APPROVED";
        let returnComment: string | null = null;

        if (assessment.name === "Mock 1" && subject.name === "Creative Arts" && cls.name === "JHS 3C") {
          status = "DRAFT"; // overdue: deadline has passed
        } else if (assessment.name === "Mock 2" && subject.name === "French" && cls.name === "JHS 3A") {
          status = "RETURNED";
          returnComment = "Missing marks for 3 students — please complete and resubmit.";
        } else if (
          assessment.name === "Mock 2" &&
          subject.name === "Religious Education" &&
          (cls.name === "JHS 3B" || cls.name === "JHS 3C")
        ) {
          status = "SUBMITTED";
        } else if (assessment.name === "Mock 3") {
          status = "DRAFT";
        }

        sheetRows.push({
          school_id: cls.school_id,
          assessment_id: assessment.id,
          class_id: cls.id,
          subject_id: subject.id,
          status,
          return_comment: returnComment,
        });
      }
    }
  }
  await upsert(
    sheetRows,
    (rows) => db.from("score_sheets").upsert(rows, { onConflict: "school_id,assessment_id,class_id,subject_id" }),
    "Score sheets",
  );

  const { data: sheets } = await db
    .from("score_sheets")
    .select("id, school_id, assessment_id, class_id, subject_id")
    .in("school_id", schoolIds);
  if (!sheets?.length) throw new Error("Score sheets missing after insert.");

  const sheetKey = (assessmentId: string, classId: string, subjectId: string) =>
    `${assessmentId}:${classId}:${subjectId}`;
  const sheetMap = new Map(sheets.map((sheet) => [sheetKey(sheet.assessment_id, sheet.class_id, sheet.subject_id), sheet.id]));

  // Scores for Mock 1 and Mock 2 -------------------------------------------
  console.log("→ Creating demo scores (Mock 1 & Mock 2)…");
  const scoreRows: Tables["scores"]["Insert"][] = [];
  const graded = assessments.filter((a) => a.name === "Mock 1" || a.name === "Mock 2");

  for (const assessment of graded) {
    for (const student of students.filter((s) => s.school_id === assessment.school_id)) {
      for (const subject of (subjects ?? []).filter((s) => s.school_id === assessment.school_id)) {
        if (!student.class_id) continue;
        const sheetId = sheetMap.get(sheetKey(assessment.id, student.class_id, subject.id));
        if (!sheetId) continue;

        const h = hash(`${student.id}:${subject.id}:${assessment.id}`);
        const absent = h % 100 < 2; // ~2% absent
        const examScore = 20 + (h % 61); // 20..80
        const classScore = 22 + (Math.floor(h / 7) % 59); // 22..80
        const total = Math.round((0.3 * classScore + 0.7 * examScore) * 100) / 100;
        const { grade, remark } = gradeFor(total);

        scoreRows.push({
          school_id: assessment.school_id,
          student_id: student.id,
          subject_id: subject.id,
          assessment_id: assessment.id,
          score_sheet_id: sheetId,
          class_score: absent ? null : classScore,
          exam_score: absent ? null : examScore,
          total_score: absent ? null : total,
          grade: absent ? null : grade,
          grade_remark: absent ? "Absent" : remark,
          component_scores: {},
          is_absent: absent,
        });
      }
    }
  }
  await upsert(
    scoreRows,
    (rows) => db.from("scores").upsert(rows, { onConflict: "student_id,subject_id,assessment_id" }),
    "Scores",
  );

  // Subject positions (rank with ties) --------------------------------------
  console.log("→ Ranking students per subject…");
  const { data: savedScores } = await db
    .from("scores")
    .select("id, student_id, subject_id, assessment_id, total_score, is_absent")
    .in("school_id", schoolIds);
  const studentClass = new Map(students.map((s) => [s.id, s.class_id ?? ""]));

  type SavedScore = NonNullable<typeof savedScores>[number];
  const groups = new Map<string, SavedScore[]>();
  for (const score of savedScores ?? []) {
    if (score.is_absent || score.total_score === null) continue;
    const key = `${score.assessment_id}:${studentClass.get(score.student_id)}:${score.subject_id}`;
    const list = groups.get(key) ?? [];
    list.push(score);
    groups.set(key, list);
  }

  const positionUpdates: Array<{ id: string; subject_position: number }> = [];
  for (const list of groups.values()) {
    list.sort((a, b) => Number(b.total_score) - Number(a.total_score));
    let lastScore: number | null = null;
    let lastRank = 0;
    list.forEach((score, index) => {
      const value = Number(score.total_score);
      const rank = lastScore !== null && value === lastScore ? lastRank : index + 1;
      lastScore = value;
      lastRank = rank;
      positionUpdates.push({ id: score.id, subject_position: rank });
    });
  }

  for (const update of positionUpdates) {
    const { error } = await db.from("scores").update({ subject_position: update.subject_position }).eq("id", update.id);
    if (error) throw new Error(`Position update failed: ${error.message}`);
  }

  // Report meta for Mock 2 --------------------------------------------------
  const reportRows: Tables["report_meta"]["Insert"][] = [];
  for (const assessment of assessments.filter((a) => a.name === "Mock 2")) {
    for (const student of students.filter((s) => s.school_id === assessment.school_id)) {
      const h = hash(student.id);
      reportRows.push({
        school_id: assessment.school_id,
        student_id: student.id,
        assessment_id: assessment.id,
        attendance_present: 68 + (h % 13),
        attendance_total: 80,
        conduct: h % 10 < 8 ? "Good" : "Excellent",
        attitude: h % 10 < 7 ? "Good" : "Excellent",
        interest: "Sciences",
        class_teacher_remark: "A dedicated student who participates actively in class.",
        head_teacher_remark: "Keep working hard and aim higher.",
        promoted_to: "JHS 3 (Promoted)",
        is_approved: true,
      });
    }
  }
  await upsert(
    reportRows,
    (rows) => db.from("report_meta").upsert(rows, { onConflict: "student_id,assessment_id" }),
    "Report meta",
  );

  // Verification codes (2 genuine, 1 revoked) ------------------------------
  const mock2 = assessments.find((a) => a.school_id === SCHOOL_A && a.name === "Mock 2");
  const sampleStudent = students.find((s) => s.school_id === SCHOOL_A && s.student_id === "STU-2026-0001");
  const sampleClass = classes.find((c) => c.id === sampleStudent?.class_id);

  if (mock2 && sampleStudent) {
    const verificationRows: Tables["report_verifications"]["Insert"][] = [
      { code: "GLRYM2026A", revoked: false },
      { code: "GLRYM2026B", revoked: false },
      { code: "GLRYM2026X", revoked: true },
    ].map(({ code, revoked }) => ({
      school_id: SCHOOL_A,
      student_id: sampleStudent.id,
      assessment_id: mock2.id,
      verification_code: code,
      is_revoked: revoked,
      revoked_at: revoked ? new Date().toISOString() : null,
      issued_at: new Date(Date.now() - 3 * 86400000).toISOString(),
      snapshot: {
        studentName: `${sampleStudent.first_name} ${sampleStudent.last_name}`,
        class: sampleClass?.name ?? "JHS 3A",
        term: "Term 1",
        assessment: "Mock 2",
        aggregate: 12 + (hash(sampleStudent.id) % 20),
        average: Math.round((55 + (hash(`${sampleStudent.id}avg`) % 30)) * 10) / 10,
        position: 1 + (hash(`${sampleStudent.id}pos`) % 40),
        issuedAt: new Date(Date.now() - 3 * 86400000).toISOString(),
      },
    }));
    await upsert(
      verificationRows,
      (rows) => db.from("report_verifications").upsert(rows, { onConflict: "verification_code" }),
      "Verification codes",
    );
  }

  // Remark templates --------------------------------------------------------
  const existingRemarks = await db
    .from("remark_templates")
    .select("id", { count: "exact", head: true })
    .in("school_id", schoolIds);
  if ((existingRemarks.count ?? 0) === 0) {
    const remarkRows: Tables["remark_templates"]["Insert"][] = schoolIds.flatMap((schoolId) =>
      REMARK_TEMPLATES.map((template) => ({
        school_id: schoolId,
        scope: template.scope,
        min_aggregate: template.min,
        max_aggregate: template.max,
        remark: template.remark,
      })),
    );
    await upsert(remarkRows, (rows) => db.from("remark_templates").insert(rows), "Remark templates");
  }

  // Announcement ------------------------------------------------------------
  {
    const { error } = await db.from("announcements").upsert(
      [
        {
          id: "33333333-3333-4333-8333-333333333333",
          title: "Welcome to E-Mock Analysis!",
          body: "Tip: finish your school setup (Settings) to unlock report cards. Mock 2 score entry closes in 10 days — submit your sheets on time to avoid the overdue flag.",
          type: "INFO",
          target_school_ids: [],
        },
      ],
      { onConflict: "id" },
    );
    if (error) throw new Error(`Announcement failed: ${error.message}`);
  }

  console.log("  ✓ Demo data created (2 schools, 240 students, 3 assessments).");
}
