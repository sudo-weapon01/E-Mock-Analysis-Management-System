import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { GraduationCap, Users } from "lucide-react";
import { requireSession } from "@/lib/auth/guards";
import { loadClassOptions, loadStudents } from "@/lib/data/students";
import { PageHeader } from "@/components/dashboard/page-header";
import { SkeletonBlock } from "@/components/ui/loading";
import { Button } from "@/components/ui/button";
import { StudentsView } from "@/components/students/students-view";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Students" };

export default async function StudentsPage({
  searchParams,
}: {
  searchParams: Promise<{
    search?: string;
    class?: string;
    status?: string;
    gender?: string;
    page?: string;
  }>;
}) {
  const params = await searchParams;
  await requireSession();

  return (
    <div className="space-y-5">
      <PageHeader
        title="Students"
        subtitle="Every learner in your school with passport photo, class, guardian contacts — add individually or import a whole class from Excel."
        icon={<Users className="h-6 w-6" />}
        variant="aurora"
        actions={
          <Button asChild variant="secondary">
            <Link href="/results">
              <GraduationCap className="h-4 w-4" aria-hidden /> Enter scores
            </Link>
          </Button>
        }
      />

      <Suspense fallback={<SkeletonBlock className="h-96 w-full rounded-2xl" />}>
        <StudentsContent
          search={params.search ?? ""}
          classId={params.class ?? ""}
          status={params.status ?? ""}
          gender={params.gender ?? ""}
          page={Number(params.page ?? "1")}
        />
      </Suspense>
    </div>
  );
}

async function StudentsContent({
  search,
  classId,
  status,
  gender,
  page,
}: {
  search: string;
  classId: string;
  status: string;
  gender: string;
  page: number;
}) {
  const { profile, school } = await requireSession();
  if (!school) {
    return (
      <div className="rounded-2xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
        Your account is not linked to a school.
      </div>
    );
  }

  const [students, classes] = await Promise.all([
    loadStudents(school.id, { search, classId: classId || undefined, status, gender, page }),
    loadClassOptions(school.id),
  ]);

  return (
    <StudentsView
      rows={students.rows}
      classes={classes}
      total={students.total}
      page={students.page}
      pageCount={students.pageCount}
      filters={{ search, classId, status, gender }}
      canEdit={profile.role === "ADMIN" || profile.role === "CLASS_TEACHER"}
      canDelete={profile.role === "ADMIN"}
    />
  );
}
