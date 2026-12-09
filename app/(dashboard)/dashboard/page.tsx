import Link from "next/link";
import {
  Users,
  LayoutGrid,
  BookOpen,
  TrendingUp,
  FileSpreadsheet,
  Info,
  X,
  CheckCircle2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requireSession, writeAuditLog } from "@/lib/auth/guards";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const KPI_STYLES = {
  students: { icon: Users, ring: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300" },
  classes: {
    icon: LayoutGrid,
    ring: "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300",
  },
  subjects: {
    icon: BookOpen,
    ring: "bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300",
  },
  performance: {
    icon: TrendingUp,
    ring: "bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300",
  },
} as const;

function performanceLabel(avg: number | null): string {
  if (avg === null) return "No data yet";
  if (avg >= 75) return "Excellent";
  if (avg >= 65) return "Very Good";
  if (avg >= 55) return "Good";
  if (avg >= 45) return "Average";
  return "Needs Support";
}

export default async function DashboardPage() {
  const { userId, profile, school } = await requireSession();
  const supabase = await createClient();
  const schoolId = school!.id;

  const [
    studentsRes,
    classesRes,
    subjectsRes,
    sheetsRes,
    assessmentRes,
    announcementsRes,
    activityRes,
    latestScoresRes,
  ] = await Promise.all([
    supabase
      .from("students")
      .select("id", { count: "exact", head: true })
      .eq("school_id", schoolId),
    supabase.from("classes").select("id", { count: "exact", head: true }).eq("school_id", schoolId),
    supabase
      .from("subjects")
      .select("id", { count: "exact", head: true })
      .eq("school_id", schoolId),
    supabase.from("score_sheets").select("status, assessment_id").eq("school_id", schoolId),
    supabase
      .from("assessments")
      .select("id, name, type, score_entry_deadline")
      .eq("school_id", schoolId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("announcements")
      .select("*")
      .or(`target_school_ids.ov.{${schoolId}},target_school_ids.eq.{}`)
      .lte("starts_at", new Date().toISOString())
      .or("ends_at.is.null,ends_at.gte." + new Date().toISOString()),
    supabase
      .from("audit_logs")
      .select("action, entity, created_at, actor_id")
      .eq("school_id", schoolId)
      .order("created_at", { ascending: false })
      .limit(6),
    supabase
      .from("scores")
      .select("total_score")
      .eq("school_id", schoolId)
      .not("total_score", "is", null)
      .limit(500),
  ]);

  // Dismissals for the current user
  const { data: dismissals } = await supabase
    .from("announcement_dismissals")
    .select("announcement_id")
    .eq("user_id", userId);
  const dismissedIds = new Set((dismissals ?? []).map((d) => d.announcement_id));

  const announcements = (announcementsRes.data ?? []).filter((a) => !dismissedIds.has(a.id));

  const sheetCounts = { DRAFT: 0, SUBMITTED: 0, APPROVED: 0, RETURNED: 0 };
  let overdue = 0;
  const now = Date.now();

  const { data: allAssessments } = await supabase
    .from("assessments")
    .select("id, score_entry_deadline")
    .eq("school_id", schoolId);
  const deadlineByAssessment = new Map(
    (allAssessments ?? []).map((a) => [a.id, a.score_entry_deadline]),
  );

  for (const sheet of sheetsRes.data ?? []) {
    sheetCounts[sheet.status] += 1;
    const deadline = deadlineByAssessment.get(sheet.assessment_id);
    if (
      deadline &&
      new Date(deadline).getTime() < now &&
      (sheet.status === "DRAFT" || sheet.status === "RETURNED")
    ) {
      overdue += 1;
    }
  }

  const totals = (latestScoresRes.data ?? []).map((s) => Number(s.total_score));
  const avgScore = totals.length ? totals.reduce((a, b) => a + b, 0) / totals.length : null;

  const kpis = [
    { key: "students", label: "Total Students", value: studentsRes.count ?? 0 },
    { key: "classes", label: "Total Classes", value: classesRes.count ?? 0 },
    { key: "subjects", label: "Total Subjects", value: subjectsRes.count ?? 0 },
    {
      key: "performance",
      label: "Overall Performance",
      value: avgScore === null ? "—" : `${avgScore.toFixed(1)}%`,
      sub: performanceLabel(avgScore),
    },
  ] as const;

  const setupTotal = 7;
  const setupDone = Math.max(0, Math.min(school!.setup_step, setupTotal));
  const setupComplete = setupDone >= setupTotal;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Welcome back, {profile.full_name.split(" ")[0] || "there"} — {school!.name}
          </p>
        </div>
        <Badge variant="secondary">
          {new Date().toLocaleDateString("en-GB", { dateStyle: "long" })}
        </Badge>
      </div>

      {/* Announcements from the Super Admin (dismissible) */}
      {announcements.map((a) => (
        <AnnouncementBanner key={a.id} id={a.id} title={a.title} body={a.body} type={a.type} />
      ))}

      {/* Setup checklist until the wizard is complete */}
      {!setupComplete && (
        <Card className="border-accent/60 bg-accent/5">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-base">
                <CheckCircle2 className="h-5 w-5 text-accent-foreground" />
                School setup — {setupDone} of {setupTotal} steps complete
              </CardTitle>
              <Button size="sm" asChild>
                <Link href="/settings">Continue setup</Link>
              </Button>
            </div>
            <CardDescription>
              Finish your profile, academic year, grading, classes, subjects, teachers and students
              to unlock the full system.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Progress value={(setupDone / setupTotal) * 100} aria-label="Setup progress" />
          </CardContent>
        </Card>
      )}

      {/* KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => {
          const style = KPI_STYLES[kpi.key];
          const Icon = style.icon;
          return (
            <Card key={kpi.key}>
              <CardContent className="flex items-center gap-4 p-5">
                <div
                  className={cn(
                    "flex h-12 w-12 items-center justify-center rounded-2xl",
                    style.ring,
                  )}
                >
                  <Icon className="h-6 w-6" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm text-muted-foreground">{kpi.label}</p>
                  <p className="text-2xl font-bold">{kpi.value}</p>
                  {"sub" in kpi && kpi.sub ? (
                    <p className="text-xs font-medium text-purple-600 dark:text-purple-400">
                      {kpi.sub}
                    </p>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Score sheet status widget */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <FileSpreadsheet className="h-5 w-5 text-primary" />
              Score sheet status
              {overdue > 0 ? <Badge variant="destructive">{overdue} overdue</Badge> : null}
            </CardTitle>
            <CardDescription>
              {assessmentRes.data
                ? `Latest assessment: ${assessmentRes.data.name}`
                : "No assessments created yet"}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {(
              [
                ["DRAFT", sheetCounts.DRAFT, "bg-slate-400"],
                ["SUBMITTED", sheetCounts.SUBMITTED, "bg-blue-600"],
                ["APPROVED", sheetCounts.APPROVED, "bg-green-600"],
                ["RETURNED", sheetCounts.RETURNED, "bg-orange-500"],
              ] as const
            ).map(([label, count, color]) => (
              <div key={label} className="rounded-2xl border p-4 text-center">
                <span className={cn("mx-auto mb-2 block h-2.5 w-2.5 rounded-full", color)} />
                <p className="text-2xl font-bold">{count}</p>
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {label}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Recent activity */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent activity</CardTitle>
          </CardHeader>
          <CardContent>
            {(activityRes.data ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground">No activity recorded yet.</p>
            ) : (
              <ul className="space-y-3">
                {activityRes.data!.map((log, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                    <div className="min-w-0">
                      <p className="truncate font-medium">
                        {log.action.replace(/_/g, " ").toLowerCase()}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {log.entity} · {new Date(log.created_at).toLocaleString("en-GB")}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick links */}
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" asChild>
          <Link href="/results">Enter scores</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/report-cards">Report cards</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/broadsheet">Broadsheet</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/rankings">Rankings</Link>
        </Button>
      </div>
    </div>
  );
}

async function dismissAnnouncement(formData: FormData) {
  "use server";
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const { userId, profile } = await requireSession();
  const supabase = await createClient();
  await supabase.from("announcement_dismissals").insert({
    user_id: userId,
    announcement_id: id,
  });
  await writeAuditLog({
    schoolId: profile.school_id,
    actorId: userId,
    action: "ANNOUNCEMENT_DISMISSED",
    entity: "announcement_dismissals",
    entityId: id,
  });
}

function AnnouncementBanner({
  id,
  title,
  body,
  type,
}: {
  id: string;
  title: string;
  body: string;
  type: string;
}) {
  const variant = type === "MAINTENANCE" ? "warning" : type === "NEW_FEATURE" ? "info" : "default";
  return (
    <form
      action={dismissAnnouncement}
      className={cn(
        "flex items-start gap-3 rounded-2xl border p-4",
        variant === "warning" && "border-orange-500/50 bg-orange-50 dark:bg-orange-950/40",
        variant === "info" && "border-blue-600/50 bg-blue-50 dark:bg-blue-950/40",
        variant === "default" && "border-blue-600/40 bg-blue-50 dark:bg-blue-950/30",
      )}
    >
      <Info className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">{title}</p>
        <p className="mt-0.5 whitespace-pre-line text-sm text-muted-foreground">{body}</p>
      </div>
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        aria-label={`Dismiss announcement: ${title}`}
        className="rounded-lg p-1.5 text-muted-foreground hover:bg-black/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <X className="h-4 w-4" />
      </button>
    </form>
  );
}
