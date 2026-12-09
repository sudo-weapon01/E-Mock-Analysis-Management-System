import Link from "next/link";
import {
  Users,
  LayoutGrid,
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
import { loadResultsDataset } from "@/lib/data/results";
import { getPreviewAccount } from "@/lib/demo/session";
import { buildSchoolSummary, resolveAssessment } from "@/lib/data/analytics";
import { performanceBand, gradeFor, DEFAULT_GRADE_SCALE } from "@/lib/computation/engine";
import { PageHeader } from "@/components/dashboard/page-header";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { Reveal } from "@/components/motion/reveal";
import { BarChart } from "@/components/charts/bar-chart";
import { DonutChart } from "@/components/charts/donut-chart";
import { LineChart } from "@/components/charts/line-chart";
import { RadialGauge } from "@/components/charts/radial-gauge";
import { gradeColours } from "@/components/charts/palette";
import {
  ArrowUpRight,
  BookOpenCheck,
  Trophy,
  Sparkles,
  LayoutDashboard,
} from "lucide-react";

export const dynamic = "force-dynamic";


export default async function DashboardPage() {
  const { userId, profile, school } = await requireSession();
  const supabase = await createClient();
  const schoolId = school!.id;

  // ---- Preview mode: synthetic rows so the page renders with no database ---
  // Every query below is skipped; the shapes match what the Supabase client
  // returns so the rest of the component is unchanged.
  const preview = await getPreviewAccount();
  const isPreview = Boolean(preview);

  const previewRows = preview
    ? {
        studentsRes: { count: 135, data: null },
        classesRes: { count: 5, data: null },
        subjectsRes: { count: 9, data: null },
        sheetsRes: {
          data: [
            { status: "APPROVED", assessment_id: "a1" },
            { status: "APPROVED", assessment_id: "a2" },
            { status: "APPROVED", assessment_id: "a3" },
            { status: "SUBMITTED", assessment_id: "a3" },
            { status: "SUBMITTED", assessment_id: "a2" },
            { status: "DRAFT", assessment_id: "a3" },
            { status: "RETURNED", assessment_id: "a1" },
          ] as { status: "DRAFT" | "SUBMITTED" | "APPROVED" | "RETURNED"; assessment_id: string }[],
        },
        assessmentRes: { data: { id: "a3", name: "End of Term 2", type: "SBA_TERMINAL", score_entry_deadline: null } },
        announcementsRes: { data: [] as never[] },
        activityRes: {
          data: [
            { action: "SCORES_SAVED", entity: "scores", created_at: new Date(Date.now() - 36e5).toISOString(), actor_id: "p1" },
            { action: "REPORT_GENERATED", entity: "report_cards", created_at: new Date(Date.now() - 108e5).toISOString(), actor_id: "p1" },
            { action: "SHEET_APPROVED", entity: "score_sheets", created_at: new Date(Date.now() - 18e6).toISOString(), actor_id: "p1" },
            { action: "STUDENT_IMPORTED", entity: "students", created_at: new Date(Date.now() - 9e7).toISOString(), actor_id: "p1" },
          ],
        },
      }
    : null;

  const [
    studentsRes,
    classesRes,
    subjectsRes,
    sheetsRes,
    assessmentRes,
    announcementsRes,
    activityRes,
  ] = previewRows
    ? [
        previewRows.studentsRes,
        previewRows.classesRes,
        previewRows.subjectsRes,
        previewRows.sheetsRes,
        previewRows.assessmentRes,
        previewRows.announcementsRes,
        previewRows.activityRes,
      ] as const
    : await Promise.all([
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
      ]);

  // Dismissals for the current user
  const dismissedIds = new Set<string>();
  if (!isPreview) {
    const { data: dismissals } = await supabase
      .from("announcement_dismissals")
      .select("announcement_id")
      .eq("user_id", userId);
    for (const row of dismissals ?? []) dismissedIds.add(row.announcement_id);
  }

  const announcements = (announcementsRes.data ?? []).filter((a) => !dismissedIds.has(a.id));

  const sheetCounts = { DRAFT: 0, SUBMITTED: 0, APPROVED: 0, RETURNED: 0 };
  let overdue = 0;
  const now = Date.now();

  const deadlineByAssessment = new Map<string, string | null>(
    isPreview
      ? [["a3", new Date(Date.now() - 864e5).toISOString()]]
      : (
          (
            await supabase
              .from("assessments")
              .select("id, score_entry_deadline")
              .eq("school_id", schoolId)
          ).data ?? []
        ).map((a) => [a.id, a.score_entry_deadline]),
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

  const setupTotal = 7;
  const setupDone = Math.max(0, Math.min(school!.setup_step, setupTotal));
  const setupComplete = setupDone >= setupTotal;

  // ---- Rich analytics (live school rows, or the labelled demo dataset) -----
  const dataset = await loadResultsDataset();
  const latestAssessment = resolveAssessment(dataset);
  const schoolSummary = latestAssessment
    ? buildSchoolSummary(dataset, latestAssessment.id)
    : null;

  const subjectBars = (schoolSummary?.subjectMeans ?? []).map((s) => ({
    label: s.subject.name.length > 12 ? `${s.subject.name.slice(0, 11)}…` : s.subject.name,
    value: s.mean,
    colour: s.subject.isCore ? "#2563eb" : "#7c3aed",
  }));

  const cohortTrend = latestAssessment
    ? dataset.assessments.map((a) => {
        const summary = buildSchoolSummary(dataset, a.id);
        return summary.average;
      })
    : [];

  const gradeSlices = latestAssessment
    ? (() => {
        const scale = dataset.gradingScale ?? DEFAULT_GRADE_SCALE;
        const counted = new Map<number, number>();
        for (const score of dataset.scores) {
          if (score.assessmentId !== latestAssessment.id || score.total === null) continue;
          const band = gradeFor(score.total, scale);
          if (!band) continue;
          counted.set(band.grade, (counted.get(band.grade) ?? 0) + 1);
        }
        return [1, 2, 3, 4, 5, 6, 7, 8, 9]
          .map((grade) => ({
            label: `Grade ${grade}`,
            value: counted.get(grade) ?? 0,
            colour: gradeColours[grade],
          }))
          .filter((s) => s.value > 0);
      })()
    : [];

  const bandSlices = schoolSummary
    ? (() => {
        const counts: Record<string, number> = {};
        for (const cs of schoolSummary.classSummaries) {
          for (const row of cs.rows) {
            const band = performanceBand(row.average);
            counts[band.label] = (counts[band.label] ?? 0) + 1;
          }
        }
        const palette = ["#059669", "#10b981", "#eab308", "#f97316", "#ef4444", "#94a3b8"];
        return Object.entries(counts).map(([label, value], i) => ({
          label,
          value,
          colour: palette[i % palette.length],
        }));
      })()
    : [];

  const topStudents = schoolSummary
    ? schoolSummary.classSummaries
        .flatMap((cs) => cs.rows)
        .filter((r) => r.average !== null)
        .sort((a, b) => (b.average ?? 0) - (a.average ?? 0))
        .slice(0, 5)
    : [];

  return (
    <div className="space-y-5">
      <PageHeader
        title={`Welcome back, ${profile.full_name.split(" ")[0] || "there"}`}
        subtitle={`${school!.name}${latestAssessment ? ` · ${latestAssessment.name}` : ""} — ${
          new Date().toLocaleDateString("en-GB", { dateStyle: "long" })
        }`}
        icon={<LayoutDashboard className="h-6 w-6" />}
        variant="night"
        badge={
          dataset.source === "demo" ? (
            <Badge variant="gold" className="gap-1">
              <Sparkles className="h-3 w-3" /> Demo data
            </Badge>
          ) : (
            <Badge variant="success">Live data</Badge>
          )
        }
        actions={
          <>
            <Button size="sm" className="sheen bg-white/15 text-white hover:bg-white/25" asChild>
              <Link href="/results">
                Enter scores <ArrowUpRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button size="sm" variant="gold" asChild>
              <Link href="/analysis">View analysis</Link>
            </Button>
          </>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <HeroStat
            label="Overall performance"
            value={schoolSummary?.average === null || !schoolSummary ? "—" : `${schoolSummary.average}%`}
            caption={schoolSummary?.band.label ?? "No data"}
            tone="from-emerald-400/30 to-emerald-200/10"
          />
          <HeroStat
            label="Cohort pass rate"
            value={`${schoolSummary?.passRate ?? 0}%`}
            caption={`${schoolSummary?.entries ?? 0} score entries`}
            tone="from-amber-400/30 to-amber-200/10"
          />
          <HeroStat
            label="Best average"
            value={`${topStudents[0]?.average ?? "—"}%`}
            caption={topStudents[0]?.student.fullName ?? "—"}
            tone="from-blue-400/30 to-blue-200/10"
          />
          <HeroStat
            label="Classes tracked"
            value={String(dataset.classes.length)}
            caption={`${dataset.students.length} students`}
            tone="from-violet-400/30 to-violet-200/10"
          />
        </div>
      </PageHeader>

      {/* Announcements from the Super Admin (dismissible) */}
      {announcements.map((a) => (
        <AnnouncementBanner key={a.id} id={a.id} title={a.title} body={a.body} type={a.type} />
      ))}

      {/* Setup checklist until the wizard is complete */}
      {!setupComplete && (
        <Card className="border-accent/60 bg-accent/5 animate-fade-up">
          <CardHeader className="pb-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <CheckCircle2 className="h-5 w-5 text-accent-foreground" />
                School setup — {setupDone} of {setupTotal} steps complete
              </CardTitle>
              <Button size="sm" asChild>
                <Link href="/setup">Continue setup</Link>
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
        <KpiCard
          label="Total Students"
          value={studentsRes.count ?? 0}
          numericValue={studentsRes.count ?? 0}
          icon={Users}
          tone="blue"
          sub={`${schoolSummary?.classes ?? 0} classes`}
          spark={cohortTrend.filter((v): v is number => v !== null)}
        />
        <KpiCard
          label="Total Classes"
          value={classesRes.count ?? 0}
          numericValue={classesRes.count ?? 0}
          icon={LayoutGrid}
          tone="green"
          sub={`${subjectsRes.count ?? 0} subjects offered`}
          delay={60}
        />
        <KpiCard
          label="Score Entries"
          value={schoolSummary?.entries ?? 0}
          numericValue={schoolSummary?.entries ?? 0}
          icon={FileSpreadsheet}
          tone="amber"
          sub={`${overdue} overdue sheets`}
          delay={120}
        />
        <KpiCard
          label="Overall Performance"
          value={schoolSummary?.average === null || !schoolSummary ? "—" : `${schoolSummary.average}%`}
          numericValue={schoolSummary?.average ?? 0}
          decimals={1}
          suffix="%"
          icon={TrendingUp}
          tone="violet"
          sub={schoolSummary?.band.label ?? "No data yet"}
          delay={180}
        />
      </div>

      {/* Charts */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Reveal className="lg:col-span-2">
          <Card className="h-full">
            <CardHeader className="flex-row items-start justify-between gap-2 space-y-0">
              <div>
                <CardTitle className="text-base">Performance analysis</CardTitle>
                <CardDescription>
                  Average score per subject — {latestAssessment?.name ?? "no assessment yet"}
                </CardDescription>
              </div>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/analysis">
                  Details <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              <BarChart
                data={subjectBars}
                primaryLabel="School mean"
                suffix="%"
                height={250}
              />
            </CardContent>
          </Card>
        </Reveal>

        <Reveal delay={80}>
          <Card className="h-full">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Grade distribution</CardTitle>
              <CardDescription>Every subject, whole school</CardDescription>
            </CardHeader>
            <CardContent>
              <DonutChart
                data={gradeSlices}
                size={176}
                thickness={26}
                centreLabel="Grade entries"
                centreValue={String(gradeSlices.reduce((a, s) => a + s.value, 0))}
                legend={false}
              />
            </CardContent>
          </Card>
        </Reveal>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Reveal className="lg:col-span-2">
          <Card className="h-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <BookOpenCheck className="h-4 w-4 text-primary" />
                Performance tracking
              </CardTitle>
              <CardDescription>Cohort average across assessments.</CardDescription>
            </CardHeader>
            <CardContent>
              <LineChart
                labels={dataset.assessments.map((a) =>
                  a.name.replace("End of Term Examination", "End of Term").replace("Mock ", "M"),
                )}
                series={[
                  { label: "School average", points: cohortTrend, colour: "#2563eb" },
                  { label: "Target", points: cohortTrend.map(() => 65), colour: "#94a3b8", dashed: true },
                ]}
                min={30}
                max={100}
                suffix="%"
                height={230}
              />
            </CardContent>
          </Card>
        </Reveal>

        <Reveal delay={80}>
          <Card className="h-full">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Attainment bands</CardTitle>
              <CardDescription>Students by performance band</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-center">
                <RadialGauge
                  value={schoolSummary?.passRate ?? null}
                  label="pass rate"
                  size={132}
                  colour="#059669"
                  colourTo="#6ee7b7"
                />
              </div>
              <DonutChart data={bandSlices} size={120} thickness={18} legend />
            </CardContent>
          </Card>
        </Reveal>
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
                ["DRAFT", sheetCounts.DRAFT, "from-slate-400 to-slate-300"],
                ["SUBMITTED", sheetCounts.SUBMITTED, "from-blue-600 to-blue-400"],
                ["APPROVED", sheetCounts.APPROVED, "from-emerald-600 to-emerald-400"],
                ["RETURNED", sheetCounts.RETURNED, "from-orange-500 to-amber-400"],
              ] as const
            ).map(([label, count, color]) => (
              <div
                key={label}
                className="group relative overflow-hidden rounded-2xl border p-4 text-center transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div aria-hidden className={cn("absolute inset-x-0 top-0 h-1 bg-gradient-to-r", color)} />
                <p className="text-2xl font-bold tabular-nums">{count}</p>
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

      {/* Top performers */}
      <Reveal>
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <Trophy className="h-4 w-4 text-amber-500" /> Top performers
              </CardTitle>
              <CardDescription>Highest averages this assessment, whole school.</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/rankings">
                All rankings <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {topStudents.map((row, index) => (
                <div
                  key={row.student.id}
                  className="group relative overflow-hidden rounded-2xl border bg-card p-4 transition-transform duration-200 hover:-translate-y-1 hover:shadow-lift"
                  style={{
                    animation: "em-flip-in .6s cubic-bezier(.22,1,.36,1) both",
                    animationDelay: `${index * 70}ms`,
                  }}
                >
                  <div
                    aria-hidden
                    className="absolute -right-6 -top-6 h-16 w-16 rounded-full bg-accent/20 blur-xl transition-transform group-hover:scale-125"
                  />
                  <span className="inline-flex h-6 items-center rounded-full bg-muted px-2 text-[10px] font-bold">
                    #{index + 1}
                  </span>
                  <p className="mt-2 truncate text-sm font-semibold">{row.student.fullName}</p>
                  <p className="text-[11px] text-muted-foreground">{row.student.className}</p>
                  <p className="mt-1 text-lg font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                    {row.average?.toFixed(1) ?? "—"}%
                  </p>
                  <p className="text-[10px] text-muted-foreground">Aggregate {row.aggregate ?? "—"}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </Reveal>

      {/* Quick links */}
      <div className="flex flex-wrap gap-2 pb-2">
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
        <Button variant="outline" asChild>
          <Link href="/analytics">Predictive analytics</Link>
        </Button>
      </div>
    </div>
  );
}

function HeroStat({
  label,
  value,
  caption,
  tone,
}: {
  label: string;
  value: string;
  caption: string;
  tone: string;
}) {
  return (
    <div className={cn("relative overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br p-3 backdrop-blur", tone)}>
      <p className="text-[10px] font-medium uppercase tracking-wider text-white/70">{label}</p>
      <p className="mt-1 text-xl font-bold tabular-nums text-white animate-fade-up">{value}</p>
      <p className="truncate text-[11px] text-white/60">{caption}</p>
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
