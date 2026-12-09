/**
 * Demo dataset.
 *
 * The application is multi-tenant and reads everything from Supabase. A fresh
 * deployment (or a school that has not imported students yet) therefore has
 * nothing to chart. So that analysis, broadsheets, report cards and analytics
 * are explorable immediately — and so the UI can be reviewed without
 * credentials — this module generates a realistic, deterministic dataset.
 *
 * It is clearly labelled in the UI ("Demo data") and is never written back to
 * the database. The moment a school has its own students and scores, the real
 * rows are used instead (see lib/data/results.ts).
 */
import { createRng, normal, pick } from "./rng";
import { computeTotal, computeStudentResult, rankStudentResults } from "@/lib/computation/engine";
import type { Dataset } from "@/lib/data/types";

const FIRST_NAMES_M = [
  "Kwame", "Kofi", "Yaw", "Kojo", "Kwabena", "Kwaku", "Emmanuel", "Daniel", "Samuel", "Isaac",
  "Michael", "Joshua", "Prince", "Nana", "Ebenezer", "Stephen", "Francis", "Gideon", "Elijah",
  "Bernard", "Richmond", "Godfred", "Isaac", "Kelvin", "Bright", "Derrick", "Collins", "Emeka",
];

const FIRST_NAMES_F = [
  "Ama", "Akosua", "Abena", "Adwoa", "Afua", "Yaa", "Esi", "Efua", "Grace", "Mary", "Elizabeth",
  "Rebecca", "Priscilla", "Esther", "Comfort", "Gifty", "Sandra", "Naomi", "Ruth", "Hannah",
  "Gloria", "Vida", "Linda", "Gertrude", "Pamela", "Portia", "Josephine", "Sarah",
];

const LAST_NAMES = [
  "Mensah", "Owusu", "Boateng", "Asante", "Agyeman", "Adjei", "Amoah", "Appiah", "Osei",
  "Danso", "Frimpong", "Ofori", "Yeboah", "Acheampong", "Antwi", "Baffour", "Kyei", "Nkrumah",
  "Sarpong", "Tetteh", "Quartey", "Larbi", "Amponsah", "Darko", "Nyarko", "Bediako", "Ansah",
];

const CLASSES = [
  { name: "JHS 1A", level: 1 },
  { name: "JHS 1B", level: 1 },
  { name: "JHS 2A", level: 2 },
  { name: "JHS 2B", level: 2 },
  { name: "JHS 3A", level: 3 },
];

const SUBJECTS = [
  { name: "English Language", isCore: true, difficulty: 0.9 },
  { name: "Mathematics", isCore: true, difficulty: 0.86 },
  { name: "Integrated Science", isCore: true, difficulty: 0.88 },
  { name: "Social Studies", isCore: true, difficulty: 0.95 },
  { name: "Religious & Moral Education", isCore: false, difficulty: 0.99 },
  { name: "Ghanaian Language", isCore: false, difficulty: 0.97 },
  { name: "ICT", isCore: false, difficulty: 0.94 },
  { name: "Creative Arts", isCore: false, difficulty: 1.02 },
  { name: "Career Technology", isCore: false, difficulty: 0.93 },
];

// The demo cohort deliberately spans a couple of terms so the trend charts show
// a genuine upward/downward movement instead of a flat line.
const ASSESSMENTS = [
  { name: "Mid-Term 1", type: "MOCK" as const, date: "2026-10-12", term: "Term 1" },
  { name: "End of Term 1", type: "SBA_TERMINAL" as const, date: "2026-11-16", term: "Term 1" },
  { name: "Mid-Term 2", type: "MOCK" as const, date: "2027-02-08", term: "Term 2" },
  { name: "End of Term 2", type: "SBA_TERMINAL" as const, date: "2027-03-26", term: "Term 2" },
];

const CONDUCT = ["Excellent", "Very Good", "Good", "Satisfactory", "Needs improvement"];
const ATTITUDE = ["Very positive", "Positive", "Fairly positive", "Reserved", "Needs encouragement"];
const INTEREST = ["Reading", "Science", "Mathematics", "Football", "Music", "Debate", "Drawing", "ICT"];

/** Build the demo dataset exactly once per process. */
let cached: Dataset | null = null;

export function getDemoDataset(): Dataset {
  if (cached) return cached as Dataset;

  const rng = createRng(20261209);

  const classes = CLASSES.map((c, i) => ({
    id: `demo-class-${i + 1}`,
    name: c.name,
    level: c.level,
    classTeacherId: `demo-teacher-${i + 1}`,
    classTeacherName: `${pick(rng, FIRST_NAMES_M.concat(FIRST_NAMES_F))} ${pick(rng, LAST_NAMES)}`,
    studentCount: 0,
  }));

  const subjects = SUBJECTS.map((s, i) => ({
    id: `demo-subject-${i + 1}`,
    name: s.name,
    isCore: s.isCore,
    code: s.name.slice(0, 3).toUpperCase(),
    teacherName: `${pick(rng, FIRST_NAMES_M.concat(FIRST_NAMES_F))} ${pick(rng, LAST_NAMES)}`,
    difficulty: s.difficulty,
  }));

  const assessments = ASSESSMENTS.map((a, i) => ({
    id: `demo-assessment-${i + 1}`,
    name: a.name,
    type: a.type,
    date: a.date,
    termName: a.term,
    yearName: "2026/2027",
  }));

  // ---- Students -----------------------------------------------------------
  const students: Dataset["students"] = [];
  let counter = 0;

  classes.forEach((cls) => {
    const size = 24 + Math.floor(rng() * 8);
    for (let i = 0; i < size; i += 1) {
      counter += 1;
      const gender = rng() > 0.5 ? "M" : "F";
      const first = pick(rng, gender === "M" ? FIRST_NAMES_M : FIRST_NAMES_F);
      const last = pick(rng, LAST_NAMES);
      students.push({
        id: `demo-student-${counter}`,
        code: `STU-2026-${String(counter).padStart(4, "0")}`,
        firstName: first,
        lastName: last,
        fullName: `${first} ${last}`,
        gender,
        classId: cls.id,
        className: cls.name,
        level: cls.level,
        // Intrinsic ability drives every score, so a student's story is consistent.
        ability: normal(rng, 62 - (cls.level - 1) * 1.5, 13),
        photoUrl: null,
      });
    }
  });

  classes.forEach((cls) => {
    cls.studentCount = students.filter((s) => s.classId === cls.id).length;
  });

  // ---- Scores -------------------------------------------------------------
  const scores: Dataset["scores"] = [];

  for (const student of students) {
    // A per-student "growth" term so trends differ between students.
    const growth = normal(rng, 1.4, 2.2);

    assessments.forEach((assessment, aIndex) => {
      for (const subject of subjects) {
        const isAbsent = rng() < 0.012;
        if (isAbsent) {
          scores.push({
            studentId: student.id,
            subjectId: subject.id,
            assessmentId: assessment.id,
            classScore: null,
            examScore: null,
            total: null,
            isAbsent: true,
          });
          continue;
        }

        const examMean =
          ((student.ability ?? 60) + (subject.difficulty - 0.95) * 30 + aIndex * growth) *
          (1 + normal(rng, 0, 0.07));
        const examScore = Math.min(99, Math.max(6, normal(rng, examMean, 7)));
        const classScore = Math.min(100, Math.max(20, normal(rng, examMean + 6, 6)));
        const total = computeTotal(classScore, examScore, 30, 70);

        scores.push({
          studentId: student.id,
          subjectId: subject.id,
          assessmentId: assessment.id,
          classScore: Math.round(classScore * 10) / 10,
          examScore: Math.round(examScore * 10) / 10,
          total,
          isAbsent: false,
        });
      }
    });
  }

  // ---- Per-assessment aggregates + positions ------------------------------
  //
  // Note on ordering: `scores` is ordered student → assessment → subject, so we
  // build a lookup Map first. Joining with nested .find() would be O(n³) and
  // make the first render of the demo data needlessly slow.
  const scoreIndex = new Map<string, Dataset["scores"][number]>();
  for (const score of scores) {
    scoreIndex.set(`${score.assessmentId}:${score.studentId}:${score.subjectId}`, score);
  }

  const results: Dataset["results"] = new Map();

  for (const assessment of assessments) {
    for (const cls of classes) {
      const classStudents = students.filter((s) => s.classId === cls.id);
      if (!classStudents.length) continue;

      // Subject positions within the class ("1224" competition ranking).
      for (const subject of subjects) {
        const totals = classStudents.map(
          (student) => scoreIndex.get(`${assessment.id}:${student.id}:${subject.id}`)?.total ?? null,
        );

        const sorted = totals
          .map((t, i) => ({ t, i }))
          .filter((x): x is { t: number; i: number } => x.t !== null)
          .sort((a, b) => b.t - a.t);

        let lastTotal: number | null = null;
        let lastPos = 0;
        sorted.forEach((item, index) => {
          const position = item.t === lastTotal ? lastPos : index + 1;
          lastTotal = item.t;
          lastPos = position;
          const student = classStudents[item.i];
          results.set(`${assessment.id}:${student.id}:${subject.id}`, {
            studentId: student.id,
            assessmentId: assessment.id,
            subjectId: subject.id,
            position,
            aggregate: null,
            average: null,
            classPosition: null,
            cohortSize: classStudents.length,
          });
        });
      }

      // Overall aggregate + class position.
      const computed = classStudents.map((student) =>
        computeStudentResult(
          student.id,
          subjects.map((subject) => {
            const row = scoreIndex.get(`${assessment.id}:${student.id}:${subject.id}`);
            return {
              subjectId: subject.id,
              subjectName: subject.name,
              isCore: subject.isCore,
              total: row?.total ?? null,
              isAbsent: row?.isAbsent ?? false,
            };
          }),
          undefined,
          2,
        ),
      );

      const ranked = rankStudentResults(computed);
      ranked.forEach((result) => {
        results.set(`${assessment.id}:${result.studentId}:all`, {
          studentId: result.studentId,
          assessmentId: assessment.id,
          subjectId: "all",
          position: result.position,
          aggregate: result.aggregate,
          average: result.average,
          classPosition: result.position,
          cohortSize: classStudents.length,
        });
      });
    }
  }

  // ---- Report meta --------------------------------------------------------
  const reportMeta: Dataset["reportMeta"] = [];
  for (const student of students) {
    for (const assessment of assessments) {
      const present = 55 + Math.floor(rng() * 8);
      reportMeta.push({
        studentId: student.id,
        assessmentId: assessment.id,
        attendancePresent: present,
        attendanceTotal: 62,
        conduct: pick(rng, CONDUCT),
        attitude: pick(rng, ATTITUDE),
        interest: pick(rng, INTEREST),
        classTeacherRemark: null,
        headTeacherRemark: null,
        promotedTo: null,
      });
    }
  }

  const dataset: Dataset = {
    source: "demo",
    school: {
      id: "demo-school",
      name: "Glory Junior High School",
      motto: "Knowledge, Discipline, Service",
      headTeacherName: "Mr. Emmanuel Osei-Bonsu",
      headTeacherSignature: null,
      schoolStamp: null,
      logo: null,
      address: "P.O. Box 142, Achimota, Accra",
      phone: "024 266 5367",
      email: "info@gloryjhs.edu.gh",
      region: "Greater Accra",
      district: "Accra Metropolitan",
      scoreWeightClass: 30,
      scoreWeightExam: 70,
      bestNElectives: 2,
    },
    classes,
    subjects,
    assessments,
    students,
    scores,
    results,
    reportMeta,
    gradingScale: null,
    remarkRules: [],
  };

  cached = dataset;
  return dataset;
}
