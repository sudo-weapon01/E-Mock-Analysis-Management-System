import { Suspense } from "react";
import type { Metadata } from "next";
import { Building2, GraduationCap, PauseCircle, ShieldCheck } from "lucide-react";
import { requireSuperAdmin } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/dashboard/page-header";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { SkeletonBlock } from "@/components/ui/loading";
import { SchoolsManager, type SchoolRow } from "@/components/super-admin/schools-manager";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Schools — Super Admin" };

export default async function SuperAdminSchoolsPage() {
  await requireSuperAdmin();
  return (
    <div className="space-y-5">
      <Suspense fallback={<SkeletonBlock className="h-96 w-full rounded-3xl" />}>
        <SchoolsContent />
      </Suspense>
    </div>
  );
}

async function SchoolsContent() {
  await requireSuperAdmin();
  const supabase = await createClient();

  const [{ data: schools }, { data: students }, { data: staff }] = await Promise.all([
    supabase
      .from("schools")
      .select("id, name, region, district, status, setup_step, joined_at, suspension_reason")
      .order("joined_at", { ascending: false }),
    supabase.from("students").select("school_id").eq("status", "ACTIVE"),
    supabase.from("profiles").select("school_id").not("school_id", "is", null),
  ]);

  const studentCount = new Map<string, number>();
  for (const student of students ?? []) {
    if (!student.school_id) continue;
    studentCount.set(student.school_id, (studentCount.get(student.school_id) ?? 0) + 1);
  }

  const staffCount = new Map<string, number>();
  for (const member of staff ?? []) {
    if (!member.school_id) continue;
    staffCount.set(member.school_id, (staffCount.get(member.school_id) ?? 0) + 1);
  }

  const rows: SchoolRow[] = (schools ?? []).map((school) => ({
    id: school.id,
    name: school.name,
    region: school.region,
    district: school.district,
    status: school.status as SchoolRow["status"],
    setupStep: school.setup_step,
    joinedAt: school.joined_at,
    students: studentCount.get(school.id) ?? 0,
    staff: staffCount.get(school.id) ?? 0,
    suspensionReason: school.suspension_reason,
  }));

  const active = rows.filter((row) => row.status === "ACTIVE").length;

  return (
    <>
      <PageHeader
        title="Schools"
        subtitle="Every school on the platform. Create a school with its first administrator, or suspend and reactivate access."
        icon={<Building2 className="h-6 w-6" />}
        variant="night"
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard icon={Building2} label="Schools" value={rows.length} tone="blue" />
        <KpiCard icon={ShieldCheck} label="Active" value={active} tone="green" />
        <KpiCard icon={PauseCircle} label="Suspended" value={rows.length - active} tone="rose" />
        <KpiCard
          icon={GraduationCap}
          label="Students"
          value={rows.reduce((sum, row) => sum + row.students, 0)}
          tone="violet"
        />
      </div>

      <SchoolsManager rows={rows} />
    </>
  );
}
