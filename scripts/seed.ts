/**
 * Demo seed (npm run seed) — needs NEXT_PUBLIC_SUPABASE_URL and
 * SUPABASE_SERVICE_ROLE_KEY in .env.local (or in the shell).
 *
 * Creates everything the demo needs in one run:
 *   1. demo school data  (scripts/seed-data.ts): 2 schools, academic year,
 *      terms, classes, subjects, 240 students, assessments, score sheets,
 *      scores with grades and positions, report meta, verification codes,
 *      grading scales, remark templates, announcement
 *   2. auth users        Super Admin + 2 schools × 10 staff
 *   3. teacher links     class teachers & subject teachers
 *   4. storage assets    logo, signature, stamp, student photos
 *
 * Idempotent: safe to re-run, existing rows are kept.
 */
import { createClient } from "@supabase/supabase-js";
import { deflateSync } from "node:zlib";
import type { Database } from "../lib/supabase/database.types";
import { seedDemoData } from "./seed-data";

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------
const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!URL_ || !SERVICE_ROLE) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. " +
      "Copy .env.example to .env.local and fill in your Supabase project values.",
  );
  process.exit(1);
}

const db = createClient<Database>(URL_, SERVICE_ROLE, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const SCHOOL_A = "11111111-1111-4111-8111-111111111111";
const SCHOOL_B = "22222222-2222-4222-8222-222222222222";

const SUPER_ADMIN_EMAIL = process.env.SEED_SUPER_ADMIN_EMAIL ?? "superadmin@emock.app";
const SUPER_ADMIN_PASSWORD = process.env.SEED_SUPER_ADMIN_PASSWORD ?? "SuperAdmin123!";
const STAFF_PASSWORD = process.env.SEED_STAFF_PASSWORD ?? "Teacher123!";

// ---------------------------------------------------------------------------
// Minimal PNG encoder (solid colour + border) for placeholder images
// ---------------------------------------------------------------------------
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const typeBuf = Buffer.from(type, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])));
  return Buffer.concat([len, typeBuf, data, crc]);
}

/** Solid-colour PNG with a lighter inner square — good enough as a placeholder. */
function makePlaceholderPng(width: number, height: number, rgb: [number, number, number]): Buffer {
  const [r, g, b] = rgb;
  const raw = Buffer.alloc(height * (1 + width * 3));
  let o = 0;
  for (let y = 0; y < height; y++) {
    raw[o++] = 0; // filter: none
    for (let x = 0; x < width; x++) {
      const inset = x > width * 0.25 && x < width * 0.75 && y > height * 0.25 && y < height * 0.75;
      const factor = inset ? 0.75 : 1;
      raw[o++] = Math.round(r * factor);
      raw[o++] = Math.round(g * factor);
      raw[o++] = Math.round(b * factor);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function hashColour(seed: string): [number, number, number] {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return [80 + (h % 140), 80 + ((h >> 8) % 140), 80 + ((h >> 16) % 140)];
}

// ---------------------------------------------------------------------------
// Auth user creation (idempotent)
// ---------------------------------------------------------------------------
interface StaffSpec {
  email: string;
  fullName: string;
  role: "ADMIN" | "CLASS_TEACHER" | "SUBJECT_TEACHER";
  schoolId: string;
}

async function ensureUser(
  email: string,
  fullName: string,
  role: string,
  schoolId: string | null,
  password: string,
) {
  const { data: list } = await db.auth.admin.listUsers({ page: 1, perPage: 200 });
  const existing = list?.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
  if (existing) return existing.id;

  const { data, error } = await db.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: {
      full_name: fullName,
      role,
      school_id: schoolId ?? "",
      must_change_password: false,
    },
  });
  if (error) throw new Error(`Failed to create ${email}: ${error.message}`);
  return data.user.id;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
async function main() {
  await seedDemoData(db);

  console.log("→ Seeding demo users…");

  // Super Admin (2FA enrolment is enforced by the app in Phase 2)
  await ensureUser(SUPER_ADMIN_EMAIL, "Platform Owner", "SUPER_ADMIN", null, SUPER_ADMIN_PASSWORD);
  console.log(`  • super admin: ${SUPER_ADMIN_EMAIL}`);

  const schools = [
    { id: SCHOOL_A, slug: "gloryjhs", prefix: "Glory JHS" },
    { id: SCHOOL_B, slug: "hopejhs", prefix: "Hope Academy JHS" },
  ];

  const teacherNames = [
    "Yaw Mensah",
    "Abena Osei",
    "Kofi Asante",
    "Esi Boateng",
    "Selorm Owusu",
    "Priscilla Tetteh",
    "Nana Amoah",
    "Fiifi Darko",
    "Adwoa Frimpong",
    "Kojo Oppong",
  ];

  for (const school of schools) {
    const staff: StaffSpec[] = [
      {
        email: `admin@${school.slug}.edu.gh`,
        fullName: `Head Teacher – ${school.prefix}`,
        role: "ADMIN",
        schoolId: school.id,
      },
    ];
    // 3 class teachers + 6 subject teachers
    teacherNames.forEach((name, i) => {
      const role = i < 3 ? "CLASS_TEACHER" : "SUBJECT_TEACHER";
      const local = name.toLowerCase().replace(/[^a-z]+/g, ".");
      staff.push({
        email: `${local}${i < 3 ? "" : i}@${school.slug}.edu.gh`,
        fullName: name,
        role,
        schoolId: school.id,
      });
    });

    for (const member of staff) {
      await ensureUser(member.email, member.fullName, member.role, member.schoolId, STAFF_PASSWORD);
    }
    console.log(`  • ${school.prefix}: ${staff.length} staff accounts`);
  }

  // Link class teachers (3 classes) and subject teachers (9 subjects, round-robin)
  for (const school of schools) {
    const { data: profiles } = await db
      .from("profiles")
      .select("id, full_name, role")
      .eq("school_id", school.id)
      .neq("role", "ADMIN")
      .order("full_name");

    const classTeachers = (profiles ?? []).filter((p) => p.role === "CLASS_TEACHER");
    const subjectTeachers = (profiles ?? []).filter((p) => p.role === "SUBJECT_TEACHER");

    const { data: classes } = await db
      .from("classes")
      .select("id")
      .eq("school_id", school.id)
      .order("name");

    for (const [i, cls] of (classes ?? []).entries()) {
      const teacher = classTeachers[i % classTeachers.length];
      if (teacher) {
        await db.from("classes").update({ class_teacher_id: teacher.id }).eq("id", cls.id);
      }
    }

    const { data: classSubjects } = await db
      .from("class_subjects")
      .select("id")
      .eq("school_id", school.id);

    for (const [i, cs] of (classSubjects ?? []).entries()) {
      const teacher = subjectTeachers[i % subjectTeachers.length];
      if (teacher) {
        await db.from("class_subjects").update({ subject_teacher_id: teacher.id }).eq("id", cs.id);
      }
    }
    console.log(`  • ${school.prefix}: teachers linked to classes & subjects`);
  }

  // Head teacher name + school assets (logo, signature, stamp)
  console.log("→ Uploading school assets…");
  for (const school of schools) {
    const { data: profile } = await db
      .from("profiles")
      .select("full_name")
      .eq("school_id", school.id)
      .eq("role", "ADMIN")
      .maybeSingle();

    const assets: Array<[string, Buffer]> = [
      ["logo.png", makePlaceholderPng(160, 160, hashColour(`${school.id}-logo`))],
      ["signature.png", makePlaceholderPng(320, 120, [30, 30, 60])],
      ["stamp.png", makePlaceholderPng(180, 180, [180, 30, 40])],
    ];

    const paths: Record<string, string> = {};
    for (const [name, buf] of assets) {
      const path = `${school.id}/${name}`;
      const { error } = await db.storage
        .from("school-assets")
        .upload(path, buf, { contentType: "image/png", upsert: true });
      if (error) throw new Error(`Storage upload failed (${path}): ${error.message}`);
      paths[name] = path;
    }

    await db
      .from("schools")
      .update({
        logo: paths["logo.png"],
        head_teacher_signature: paths["signature.png"],
        school_stamp: paths["stamp.png"],
        head_teacher_name: profile?.full_name ?? "Head Teacher",
      })
      .eq("id", school.id);
  }

  // Student passport photo placeholders
  console.log("→ Uploading student photo placeholders (240)…");
  for (const school of schools) {
    const { data: students } = await db
      .from("students")
      .select("id, student_id")
      .eq("school_id", school.id);

    let uploaded = 0;
    for (const student of students ?? []) {
      const path = `${school.id}/${student.student_id}.png`;
      const buf = makePlaceholderPng(128, 128, hashColour(student.student_id));
      const { error } = await db.storage
        .from("student-photos")
        .upload(path, buf, { contentType: "image/png", upsert: true });
      if (error) throw new Error(`Photo upload failed (${path}): ${error.message}`);
      await db.from("students").update({ passport_photo: path }).eq("id", student.id);
      uploaded++;
    }
    console.log(`  • ${uploaded} photos uploaded for ${school.id.slice(0, 8)}…`);
  }

  // Audit row: seed completed
  await db.from("audit_logs").insert({
    school_id: null,
    actor_id: null,
    action: "SEED_TS_COMPLETED",
    entity: "schools",
    entity_id: null,
    before: null,
    after: { note: "Demo users and storage assets created by scripts/seed.ts" },
  });

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  console.log("\n──────────────────────────────────────────────────────────");
  console.log(" ✔ Seed complete — demo logins (" + appUrl + "/login)");
  console.log("──────────────────────────────────────────────────────────");
  console.log(" SUPER ADMIN   " + SUPER_ADMIN_EMAIL + "  /  " + SUPER_ADMIN_PASSWORD);
  console.log("               → lands on /super-admin");
  console.log(" GLORY JHS     admin@gloryjhs.edu.gh  /  " + STAFF_PASSWORD);
  console.log(" HOPE ACADEMY  admin@hopejhs.edu.gh   /  " + STAFF_PASSWORD);
  console.log(" TEACHERS      yaw.mensah@gloryjhs.edu.gh (class teacher)");
  console.log("               esi.boateng4@gloryjhs.edu.gh (subject teacher)");
  console.log("               password: " + STAFF_PASSWORD);
  console.log(" VERIFY CODES  GLRYM2026A, GLRYM2026B (valid) · GLRYM2026X (revoked)");
  console.log("               → " + appUrl + "/verify");
  console.log("──────────────────────────────────────────────────────────\n");
}

main().catch((err) => {
  console.error("Seed failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
