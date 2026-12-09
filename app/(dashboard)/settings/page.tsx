import { requireSession } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { signedAssetUrls } from "@/lib/storage/assets";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SchoolProfileForm } from "@/components/settings/school-profile-form";
import { Require2faToggle } from "@/components/settings/require-2fa-toggle";
import { SchoolAssetsPanel } from "@/components/settings/school-assets-panel";
import { AcademicPanel, type TermRow, type YearRow } from "@/components/settings/academic-panel";
import {
  ClassesPanel,
  SubjectsPanel,
  type ManagedClass,
  type ManagedSubject,
  type StaffOption,
} from "@/components/settings/curriculum-panel";
import { TeachersPanel, type StaffRow } from "@/components/settings/teachers-panel";
import { GradingPanel, RemarksPanel, type GradeBand, type RemarkRow } from "@/components/settings/grading-remarks-panel";
import { PageHeader } from "@/components/dashboard/page-header";
import { Settings as SettingsIcon } from "lucide-react";
import { DEMO_STAFF } from "@/lib/demo/preview";
import { getPreviewAccount } from "@/lib/demo/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { userId, profile, school } = await requireSession();
  const supabase = await createClient();
  const canEdit = profile.role === "ADMIN";
  const preview = await getPreviewAccount();
  const schoolId = school!.id;

  const [
    staffResult,
    yearsResult,
    termsResult,
    classesResult,
    subjectsResult,
    classSubjects,
    bandsResult,
    remarksResult,
    students,
  ] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("id, full_name, role, is_active, must_change_password")
        .eq("school_id", schoolId)
        .order("full_name"),
      supabase
        .from("academic_years")
        .select("id, name, start_date, end_date, is_current")
        .eq("school_id", schoolId)
        .order("name", { ascending: false }),
      supabase
        .from("terms")
        .select("id, name, academic_year_id, start_date, end_date, is_current, academic_years(name)")
        .eq("school_id", schoolId)
        .order("name"),
      supabase
        .from("classes")
        .select("id, name, level, class_teacher_id")
        .eq("school_id", schoolId)
        .order("name"),
      supabase.from("subjects").select("id, name, code, type").eq("school_id", schoolId).order("name"),
      supabase.from("class_subjects").select("subject_id, subject_teacher_id").eq("school_id", schoolId),
      supabase
        .from("grading_scales")
        .select("id, min_score, max_score, grade, remark, is_pass")
        .eq("school_id", schoolId)
        .order("grade"),
      supabase
        .from("remark_templates")
        .select("id, scope, min_aggregate, max_aggregate, remark")
        .eq("school_id", schoolId)
        .order("min_aggregate"),
      supabase.from("students").select("class_id").eq("school_id", schoolId),
    ]);

  const staff = staffResult.data ?? [];
  const namesById = new Map(staff.map((member) => [member.id, member.full_name]));

  // Emails live in auth.users, so they are resolved with the service role.
  const emailById = new Map<string, string>();
  try {
    const admin = createAdminClient();
    const { data } = await admin.auth.admin.listUsers({ page: 1, perPage: 500 });
    for (const user of data?.users ?? []) {
      if (user.email) emailById.set(user.id, user.email);
    }
  } catch {
    // Service role unavailable in this environment — emails simply stay hidden.
  }

  const studentCounts = new Map<string, number>();
  for (const student of students.data ?? []) {
    if (!student.class_id) continue;
    studentCounts.set(student.class_id, (studentCounts.get(student.class_id) ?? 0) + 1);
  }

  const subjectTeacher = new Map<string, string>();
  for (const link of classSubjects.data ?? []) {
    if (link.subject_teacher_id && !subjectTeacher.has(link.subject_id)) {
      subjectTeacher.set(link.subject_id, namesById.get(link.subject_teacher_id) ?? "");
    }
  }

  const classes: ManagedClass[] = (classesResult.data ?? []).map((cls) => ({
    id: cls.id,
    name: cls.name,
    level: cls.level,
    class_teacher_id: cls.class_teacher_id,
    teacher_name: cls.class_teacher_id ? (namesById.get(cls.class_teacher_id) ?? null) : null,
    student_count: studentCounts.get(cls.id) ?? 0,
  }));

  const teacherOptions: StaffOption[] = staff
    .filter((member) => member.role !== "SUPER_ADMIN")
    .map((member) => ({ id: member.id, full_name: member.full_name || "Unnamed", role: member.role }));

  const subjects: ManagedSubject[] = (subjectsResult.data ?? []).map((subject) => ({
    id: subject.id,
    name: subject.name,
    code: subject.code,
    type: subject.type as ManagedSubject["type"],
    teacher_name: subjectTeacher.get(subject.id) || null,
  }));

  const years: YearRow[] = (yearsResult.data ?? []).map((year) => ({
    id: year.id,
    name: year.name,
    start_date: year.start_date,
    end_date: year.end_date,
    is_current: year.is_current,
  }));

  const yearNameById = new Map(years.map((year) => [year.id, year.name]));
  const terms: TermRow[] = (termsResult.data ?? []).map((term) => ({
    id: term.id,
    name: term.name,
    academic_year_id: term.academic_year_id,
    year_name: yearNameById.get(term.academic_year_id) ?? "",
    start_date: term.start_date,
    end_date: term.end_date,
    is_current: term.is_current,
  }));

  const staffRows: StaffRow[] = preview
    ? DEMO_STAFF.map((member) => ({
        id: member.id,
        full_name: member.full_name,
        role: member.role,
        is_active: member.is_active,
        must_change_password: false,
        email: null,
      }))
    : staff.map((member) => ({
        id: member.id,
        full_name: member.full_name,
        role: member.role,
        is_active: member.is_active,
        must_change_password: member.must_change_password,
        email: emailById.get(member.id) ?? null,
      }));

  const gradeBands: GradeBand[] = (bandsResult.data ?? []).length
    ? (bandsResult.data ?? []).map((band) => ({
        id: band.id,
        min_score: Number(band.min_score),
        max_score: Number(band.max_score),
        grade: band.grade,
        remark: band.remark,
        is_pass: band.is_pass,
      }))
    : [];

  const remarkRows: RemarkRow[] = (remarksResult.data ?? []).map((template) => ({
    id: template.id,
    scope: template.scope as RemarkRow["scope"],
    min_aggregate: template.min_aggregate,
    max_aggregate: template.max_aggregate,
    remark: template.remark,
  }));

  const assetUrls = await signedAssetUrls("school-assets", [
    school!.logo,
    school!.head_teacher_signature,
    school!.school_stamp,
  ]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Settings"
        subtitle="School profile and branding, academic calendar, classes, subjects, teacher accounts, grading scale and the remark bank."
        icon={<SettingsIcon className="h-6 w-6" />}
        variant="night"
      />

      <Tabs defaultValue="school" className="space-y-4">
        <TabsList className="h-auto flex-wrap justify-start gap-1 bg-muted/60 p-1">
          <TabsTrigger value="school">School &amp; branding</TabsTrigger>
          <TabsTrigger value="academic">Academic</TabsTrigger>
          <TabsTrigger value="classes">Classes</TabsTrigger>
          <TabsTrigger value="subjects">Subjects</TabsTrigger>
          <TabsTrigger value="teachers">Teachers</TabsTrigger>
          <TabsTrigger value="grading">Grading</TabsTrigger>
          <TabsTrigger value="remarks">Remarks</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
        </TabsList>

        <TabsContent value="school" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>School profile</CardTitle>
              <CardDescription>
                {canEdit
                  ? "Shown on report cards, broadsheets and printed reports."
                  : "Only school administrators can edit the profile."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <SchoolProfileForm school={school!} canEdit={canEdit} />
            </CardContent>
          </Card>

          <SchoolAssetsPanel
            canEdit={canEdit}
            urls={{
              logo: school!.logo ? (assetUrls[school!.logo] ?? null) : null,
              signature: school!.head_teacher_signature
                ? (assetUrls[school!.head_teacher_signature] ?? null)
                : null,
              stamp: school!.school_stamp ? (assetUrls[school!.school_stamp] ?? null) : null,
            }}
          />
        </TabsContent>

        <TabsContent value="academic">
          <AcademicPanel years={years} terms={terms} canEdit={canEdit} />
        </TabsContent>

        <TabsContent value="classes">
          <ClassesPanel classes={classes} teachers={teacherOptions} canEdit={canEdit} />
        </TabsContent>

        <TabsContent value="subjects">
          <SubjectsPanel subjects={subjects} canEdit={canEdit} />
        </TabsContent>

        <TabsContent value="teachers">
          <TeachersPanel staff={staffRows} currentUserId={userId} canEdit={canEdit} />
        </TabsContent>

        <TabsContent value="grading">
          <GradingPanel bands={gradeBands} canEdit={canEdit} />
        </TabsContent>

        <TabsContent value="remarks">
          <RemarksPanel templates={remarkRows} canEdit={canEdit} />
        </TabsContent>

        <TabsContent value="security">
          <Card>
            <CardHeader>
              <CardTitle>Security</CardTitle>
              <CardDescription>Session timeout, two-factor authentication and password policy.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border p-4">
                  <p className="text-sm font-semibold">Auto-logout</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Users are logged out after <strong>{school!.session_timeout_minutes} minutes</strong> of
                    inactivity.
                  </p>
                </div>
                <div className="rounded-2xl border p-4">
                  <p className="text-sm font-semibold">Password policy</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Minimum 8 characters with letters and numbers; common passwords blocked; forced change
                    on first login.
                  </p>
                </div>
              </div>

              <Require2faToggle canEdit={canEdit} enabled={school!.require_2fa} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
