import Link from "next/link";
import {
  School,
  ShieldCheck,
  PauseCircle,
  Users,
  UserCog,
  GraduationCap,
  ArrowRight,
} from "lucide-react";
import { requireSuperAdmin } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getPreviewAccount } from "@/lib/demo/session";

export const dynamic = "force-dynamic";

const KPIS = [
  { key: "schools", label: "Total schools", icon: School, cls: "bg-blue-100 text-blue-700" },
  { key: "active", label: "Active", icon: ShieldCheck, cls: "bg-green-100 text-green-700" },
  { key: "suspended", label: "Suspended", icon: PauseCircle, cls: "bg-red-100 text-red-700" },
  {
    key: "students",
    label: "Students (all schools)",
    icon: GraduationCap,
    cls: "bg-purple-100 text-purple-700",
  },
  { key: "users", label: "Users (all schools)", icon: Users, cls: "bg-orange-100 text-orange-700" },
  { key: "admins", label: "School admins", icon: UserCog, cls: "bg-slate-200 text-slate-700" },
] as const;

export default async function SuperAdminOverviewPage() {
  await requireSuperAdmin();
  const supabase = await createClient();
  const preview = await getPreviewAccount();

  const [
    schoolsRes,
    activeRes,
    suspendedRes,
    studentsRes,
    usersRes,
    adminsRes,
    recentRes,
    activityRes,
  ] = preview
    ? [
        {
          data: [
            { id: "s1", name: "Glory Junior High School", status: "ACTIVE", setup_step: 7, joined_at: "2026-09-01", region: "Greater Accra" },
            { id: "s2", name: "Hope Academy JHS", status: "ACTIVE", setup_step: 4, joined_at: "2026-10-12", region: "Ashanti" },
            { id: "s3", name: "St. Theresa R/C JHS", status: "SUSPENDED", setup_step: 7, joined_at: "2026-08-20", region: "Central" },
            { id: "s4", name: "Bright Future Preparatory", status: "ACTIVE", setup_step: 7, joined_at: "2026-11-02", region: "Western" },
          ],
        },
        { count: 3 },
        { count: 1 },
        { count: 486 },
        { count: 24 },
        { count: 4 },
        {
          data: [
            { id: "s4", name: "Bright Future Preparatory", status: "ACTIVE", setup_step: 7, joined_at: "2026-11-02", region: "Western" },
            { id: "s2", name: "Hope Academy JHS", status: "ACTIVE", setup_step: 4, joined_at: "2026-10-12", region: "Ashanti" },
          ],
        },
        {
          data: [
            { action: "SCHOOL_CREATED", entity: "schools", school_id: "s4", created_at: new Date(Date.now() - 706e5).toISOString() },
            { action: "SCORES_SAVED", entity: "scores", school_id: "s1", created_at: new Date(Date.now() - 36e5).toISOString() },
            { action: "SCHOOL_SUSPENDED", entity: "schools", school_id: "s3", created_at: new Date(Date.now() - 158e5).toISOString() },
          ],
        },
      ] as const
    : await Promise.all([
    supabase.from("schools").select("id, name, status, setup_step, joined_at, region"),
    supabase.from("schools").select("id", { count: "exact", head: true }).eq("status", "ACTIVE"),
    supabase.from("schools").select("id", { count: "exact", head: true }).eq("status", "SUSPENDED"),
    supabase.from("students").select("id", { count: "exact", head: true }),
    supabase.from("profiles").select("id", { count: "exact", head: true }),
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "ADMIN"),
    supabase
      .from("schools")
      .select("id, name, status, setup_step, joined_at, region")
      .order("joined_at", { ascending: false })
      .limit(8),
    supabase
      .from("audit_logs")
      .select("action, entity, school_id, created_at")
      .order("created_at", { ascending: false })
      .limit(8),
  ]);

  const values: Record<string, number> = {
    schools: schoolsRes.data?.length ?? 0,
    active: activeRes.count ?? 0,
    suspended: suspendedRes.count ?? 0,
    students: studentsRes.count ?? 0,
    users: usersRes.count ?? 0,
    admins: adminsRes.count ?? 0,
  };

  const incompleteSetup = (schoolsRes.data ?? []).filter((s) => s.setup_step < 7).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Platform overview</h1>
          <p className="text-sm text-muted-foreground">
            {values.schools} school(s) · {incompleteSetup} still completing setup
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild>
            <Link href="/super-admin/schools">
              Manage schools <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/super-admin/announcements">Announcements</Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {KPIS.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.key}>
              <CardContent className="flex items-center gap-4 p-5">
                <div
                  className={cn("flex h-11 w-11 items-center justify-center rounded-2xl", kpi.cls)}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">{kpi.label}</p>
                  <p className="text-2xl font-bold">{values[kpi.key]}</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Newest schools</CardTitle>
            <CardDescription>Setup progress and status</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {(recentRes.data ?? []).map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-3 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{s.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {s.region ?? "No region"} · joined{" "}
                      {new Date(s.joined_at).toLocaleDateString("en-GB")}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Badge variant={s.status === "ACTIVE" ? "success" : "destructive"}>
                      {s.status}
                    </Badge>
                    <Badge variant="secondary">{s.setup_step}/7</Badge>
                  </div>
                </li>
              ))}
              {(recentRes.data ?? []).length === 0 ? (
                <li className="text-sm text-muted-foreground">No schools yet.</li>
              ) : null}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent platform activity</CardTitle>
            <CardDescription>From the audit log</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {(activityRes.data ?? []).map((log, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-500" />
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
              {(activityRes.data ?? []).length === 0 ? (
                <li className="text-sm text-muted-foreground">No activity yet.</li>
              ) : null}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
