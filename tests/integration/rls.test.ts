/**
 * RLS / multi-school isolation tests (Section 9).
 *
 * These run against a LIVE Supabase (local `supabase start` or a disposable
 * cloud project) when TEST_SUPABASE_URL + TEST_SUPABASE_SERVICE_ROLE_KEY are
 * set; otherwise the whole suite is skipped so `npm test` stays green offline.
 *
 *   TEST_SUPABASE_URL=http://127.0.0.1:54321 \
 *   TEST_SUPABASE_SERVICE_ROLE_KEY=... \
 *   npm test -- tests/integration
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const URL_ = process.env.TEST_SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE =
  process.env.TEST_SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const enabled = Boolean(URL_ && SERVICE_ROLE && ANON_KEY);

const describeIf = enabled ? describe : describe.skip;

const SCHOOL_A = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const SCHOOL_B = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

interface Ctx {
  admin: SupabaseClient;
  userA: SupabaseClient;
  userB: SupabaseClient;
  superAdmin: SupabaseClient;
  emailA: string;
  emailB: string;
  emailSuper: string;
  password: string;
}

let ctx: Ctx;

async function createUser(
  admin: SupabaseClient,
  email: string,
  role: string,
  schoolId: string | null,
  password: string,
) {
  const { error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: `Test ${role}`, role, school_id: schoolId ?? "" },
  });
  if (error && !error.message?.includes("already")) throw error;
  return email;
}

async function signedInClient(email: string, password: string): Promise<SupabaseClient> {
  const client = createClient(URL_!, ANON_KEY!, { auth: { persistSession: false } });
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw new Error(`sign-in failed for ${email}: ${error.message}`);
  return client;
}

describeIf("RLS multi-school isolation (live database)", () => {
  beforeAll(async () => {
    const admin = createClient(URL_!, SERVICE_ROLE!, { auth: { persistSession: false } });

    const stamp = Date.now();
    ctx = {
      admin,
      userA: null as unknown as SupabaseClient,
      userB: null as unknown as SupabaseClient,
      superAdmin: null as unknown as SupabaseClient,
      emailA: `rls-a-${stamp}@test.local`,
      emailB: `rls-b-${stamp}@test.local`,
      emailSuper: `rls-super-${stamp}@test.local`,
      password: "RlsTest123!",
    };

    // Two schools (RLS reads profiles via the trigger, so users carry school_id)
    await admin.from("schools").upsert(
      [
        { id: SCHOOL_A, name: "RLS School A", status: "ACTIVE", setup_step: 7 },
        { id: SCHOOL_B, name: "RLS School B", status: "ACTIVE", setup_step: 7 },
      ],
      { onConflict: "id" },
    );

    await createUser(admin, ctx.emailA, "ADMIN", SCHOOL_A, ctx.password);
    await createUser(admin, ctx.emailB, "ADMIN", SCHOOL_B, ctx.password);
    await createUser(admin, ctx.emailSuper, "SUPER_ADMIN", null, ctx.password);

    ctx.userA = await signedInClient(ctx.emailA, ctx.password);
    ctx.userB = await signedInClient(ctx.emailB, ctx.password);
    ctx.superAdmin = await signedInClient(ctx.emailSuper, ctx.password);
  });

  afterAll(async () => {
    if (!enabled || !ctx) return;
    for (const email of [ctx.emailA, ctx.emailB, ctx.emailSuper]) {
      const { data } = await ctx.admin.auth.admin.listUsers({ page: 1, perPage: 200 });
      const user = data?.users.find((u) => u.email === email);
      if (user) await ctx.admin.auth.admin.deleteUser(user.id);
    }
    await ctx.admin.from("schools").delete().in("id", [SCHOOL_A, SCHOOL_B]);
  });

  it("school A admin can read own school but not school B", async () => {
    const { data: own } = await ctx.userA.from("schools").select("id, name").eq("id", SCHOOL_A);
    expect(own).toHaveLength(1);

    const { data: other } = await ctx.userA.from("schools").select("id, name").eq("id", SCHOOL_B);
    expect(other).toHaveLength(0);
  });

  it("school A admin cannot see school B students", async () => {
    await ctx.admin.from("students").insert({
      school_id: SCHOOL_B,
      student_id: "STU-RLS-0001",
      first_name: "Hidden",
      last_name: "Student",
      gender: "M",
    });

    const { data } = await ctx.userA.from("students").select("id, school_id");
    expect((data ?? []).every((s) => s.school_id === SCHOOL_A)).toBe(true);
    expect((data ?? []).some((s) => s.school_id === SCHOOL_B)).toBe(false);
  });

  it("school A admin cannot insert rows into school B", async () => {
    const { error } = await ctx.userA.from("students").insert({
      school_id: SCHOOL_B,
      student_id: "STU-RLS-HACK",
      first_name: "Evil",
      last_name: "Hacker",
      gender: "F",
    });
    expect(error).not.toBeNull();

    const { data } = await ctx.userB.from("students").select("id").eq("student_id", "STU-RLS-HACK");
    expect(data).toHaveLength(0);
  });

  it("school A admin cannot update school B rows", async () => {
    const { data: bStudents } = await ctx.admin
      .from("students")
      .select("id")
      .eq("school_id", SCHOOL_B)
      .limit(1);
    const target = bStudents?.[0];
    if (!target) return;

    const { data } = await ctx.userA
      .from("students")
      .update({ first_name: "Hacked" })
      .eq("id", target.id)
      .select();
    // RLS blocks the write: zero rows updated (no error, empty result)
    expect((data ?? []).length).toBe(0);

    const { data: check } = await ctx.admin
      .from("students")
      .select("first_name")
      .eq("id", target.id)
      .single();
    expect(check?.first_name).not.toBe("Hacked");
  });

  it("profiles: role column cannot be self-escalated", async () => {
    const { data: me } = await ctx.userA.auth.getUser();
    const { error } = await ctx.userA
      .from("profiles")
      .update({ role: "SUPER_ADMIN" })
      .eq("id", me.user!.id);
    // Column privilege revoked from `authenticated` → permission denied
    expect(error).not.toBeNull();

    const { data: after } = await ctx.userA
      .from("profiles")
      .select("role")
      .eq("id", me.user!.id)
      .single();
    expect(after?.role).toBe("ADMIN");
  });

  it("super admin can read both schools (read-only support)", async () => {
    const { data } = await ctx.superAdmin.from("schools").select("id, name");
    const ids = (data ?? []).map((s) => s.id);
    expect(ids).toContain(SCHOOL_A);
    expect(ids).toContain(SCHOOL_B);
  });

  it("storage: school A cannot write into school B prefix", async () => {
    const bytes = new Uint8Array([1, 2, 3, 4]);
    const denied = await ctx.userA.storage
      .from("student-photos")
      .upload(`${SCHOOL_B}/intrusion.png`, bytes, { upsert: true, contentType: "image/png" });
    expect(denied.error).not.toBeNull();

    const allowed = await ctx.userA.storage
      .from("student-photos")
      .upload(`${SCHOOL_A}/ok.png`, bytes, { upsert: true, contentType: "image/png" });
    expect(allowed.error).toBeNull();

    // school A cannot list/read files under school B (RLS returns nothing)
    const listB = await ctx.userA.storage.from("student-photos").list(SCHOOL_B);
    const visibleNames = (listB.data ?? []).map((f) => f.name);
    expect(visibleNames).not.toContain("intrusion.png");

    await ctx.userA.storage.from("student-photos").remove([`${SCHOOL_A}/ok.png`]);
  });

  it("announcements: targeted announcements only reach the target school", async () => {
    const annId = `cccccccc-cccc-4ccc-8ccc-cccccccc${String(Date.now()).slice(-4)}`;
    await ctx.admin.from("announcements").insert({
      id: annId,
      title: "For school B only",
      body: "secret",
      type: "INFO",
      target_school_ids: [SCHOOL_B],
      starts_at: new Date(Date.now() - 60_000).toISOString(),
    });

    const { data: forA } = await ctx.userA.from("announcements").select("id");
    expect((forA ?? []).some((a) => a.id === annId)).toBe(false);

    const { data: forB } = await ctx.userB.from("announcements").select("id");
    expect((forB ?? []).some((a) => a.id === annId)).toBe(true);

    await ctx.admin.from("announcements").delete().eq("id", annId);
  });
});
