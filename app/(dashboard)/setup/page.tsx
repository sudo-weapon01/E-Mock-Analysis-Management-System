import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Circle,
  GraduationCap,
  Image as ImageIcon,
  LayoutGrid,
  Scale,
  Users,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requireSession } from "@/lib/auth/guards";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { FinishSetupButton } from "@/components/setup/finish-setup-button";
import { getPreviewAccount } from "@/lib/demo/session";

export const metadata: Metadata = { title: "School setup" };
export const dynamic = "force-dynamic";

export default async function SetupPage() {
  const { profile, school } = await requireSession();
  if (!school) redirect("/super-admin");

  const supabase = await createClient();
  const preview = await getPreviewAccount();
  const counts = preview
    ? [
        { count: 5 },
        { count: 9 },
        { count: 135 },
        { count: 6 },
        { count: 9 },
        { count: 1 },
      ]
    : await Promise.all([
    supabase.from("classes").select("id", { count: "exact", head: true }).eq("school_id", school.id),
    supabase.from("subjects").select("id", { count: "exact", head: true }).eq("school_id", school.id),
    supabase.from("students").select("id", { count: "exact", head: true }).eq("school_id", school.id),
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("school_id", school.id)
      .neq("id", profile.id),
    supabase.from("grading_scales").select("id", { count: "exact", head: true }).eq("school_id", school.id),
    supabase
      .from("terms")
      .select("id", { count: "exact", head: true })
      .eq("school_id", school.id)
      .eq("is_current", true),
    ]);

  const [classes, subjects, students, teachers, scales, terms] = counts.map((result) => result.count ?? 0);

  const steps = [
    {
      title: "School profile & logo",
      description: "Name, motto, contacts and the logo that appears on report cards.",
      done: Boolean(school.logo && school.head_teacher_signature && school.school_stamp),
      href: "/settings",
      icon: ImageIcon,
    },
    {
      title: "Academic year & term",
      description: "Set the current academic year and term — scores and reports hang off it.",
      done: terms > 0,
      href: "/settings",
      icon: CalendarDays,
    },
    {
      title: "Classes",
      description: "Create your streams (for example JHS 1A, JHS 2B, JHS 3A).",
      done: classes > 0,
      href: "/settings",
      icon: LayoutGrid,
    },
    {
      title: "Subjects",
      description: "Add the subjects you teach and mark which ones are core.",
      done: subjects > 0,
      href: "/settings",
      icon: BookOpen,
    },
    {
      title: "Teachers",
      description: "Create accounts for class and subject teachers.",
      done: teachers > 0,
      href: "/settings",
      icon: GraduationCap,
    },
    {
      title: "Grading scale",
      description: "Confirm the BECE-style grade bands used for remarks and aggregates.",
      done: scales > 0,
      href: "/settings",
      icon: Scale,
    },
    {
      title: "Students",
      description: "Add students one by one or import them from Excel.",
      done: students > 0,
      href: "/students",
      icon: Users,
    },
  ];

  const completed = steps.filter((step) => step.done).length;
  const allDone = completed === steps.length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Set up {school.name}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {completed} of {steps.length} steps complete. You can start entering scores once classes,
            subjects and students exist.
          </p>
        </div>
        <Badge variant={allDone ? "success" : "secondary"} className="text-sm">
          {allDone ? "Ready to go" : `${Math.round((completed / steps.length) * 100)}% complete`}
        </Badge>
      </div>

      <Progress value={(completed / steps.length) * 100} aria-label="Setup progress" />

      <Card>
        <CardHeader>
          <CardTitle>Checklist</CardTitle>
          <CardDescription>
            Each step opens the page where you can complete it. Progress updates automatically.
          </CardDescription>
        </CardHeader>
        <CardContent className="divide-y divide-border">
          {steps.map((step) => (
            <div key={step.title} className="flex flex-wrap items-center gap-4 py-4 first:pt-0 last:pb-0">
              <span
                className={
                  step.done
                    ? "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300"
                    : "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground"
                }
              >
                <step.icon className="h-5 w-5" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 font-medium">
                  {step.title}
                  {step.done ? (
                    <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" aria-hidden />
                  ) : (
                    <Circle className="h-4 w-4 text-muted-foreground" aria-hidden />
                  )}
                </p>
                <p className="text-sm text-muted-foreground">{step.description}</p>
              </div>
              <Link
                href={step.href}
                className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
              >
                {step.done ? "Review" : "Set up"}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </div>
          ))}
        </CardContent>
      </Card>

      {profile.role === "ADMIN" ? (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card p-6">
          <div>
            <p className="font-medium">Finished everything?</p>
            <p className="text-sm text-muted-foreground">
              Mark setup complete to dismiss the checklist on your dashboard.
            </p>
          </div>
          <FinishSetupButton disabled={!allDone} />
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          Your school administrator completes these steps. You can already view the dashboard.
        </p>
      )}
    </div>
  );
}
