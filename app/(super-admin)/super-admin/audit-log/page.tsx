import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Activity, ChevronLeft, ChevronRight, Filter, Search, ShieldAlert } from "lucide-react";
import { requireSuperAdmin } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/dashboard/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SkeletonBlock } from "@/components/ui/loading";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Audit log — Super Admin" };

const PAGE_SIZE = 30;

const FILTERS = [
  { key: "all", label: "Everything" },
  { key: "SCORE_SHEET", label: "Score sheets" },
  { key: "SCORE_", label: "Scores" },
  { key: "SCHOOL_", label: "Schools" },
  { key: "STUDENT_", label: "Students" },
  { key: "ANNOUNCEMENT_", label: "Announcements" },
  { key: "REPORT_", label: "Verification" },
] as const;

const TONE: Record<string, string> = {
  APPROVED: "bg-green-100 text-green-700",
  ACTIVATED: "bg-green-100 text-green-700",
  CREATED: "bg-blue-100 text-blue-700",
  SUBMITTED: "bg-blue-100 text-blue-700",
  ISSUED: "bg-blue-100 text-blue-700",
  UPDATED: "bg-amber-100 text-amber-800",
  RETURNED: "bg-amber-100 text-amber-800",
  LOGIN: "bg-slate-100 text-slate-700",
  SUSPENDED: "bg-rose-100 text-rose-700",
  REVOKED: "bg-rose-100 text-rose-700",
  DELETED: "bg-rose-100 text-rose-700",
};

function toneFor(action: string) {
  const suffix = action.split("_").pop() ?? "";
  return TONE[suffix] ?? "bg-slate-100 text-slate-700";
}

function summarise(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const text = typeof value === "string" ? value : JSON.stringify(value);
  if (!text) return null;
  return text.length > 220 ? `${text.slice(0, 217)}…` : text;
}

export default async function AuditLogPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; filter?: string; school?: string; page?: string }>;
}) {
  return (
    <div className="space-y-5">
      <PageHeader
        title="Audit log"
        subtitle="Every consequential action on the platform — who did it, to which record, and what changed."
        icon={<Activity className="h-6 w-6" />}
        variant="night"
      />
      <Suspense fallback={<SkeletonBlock className="h-96 w-full rounded-3xl" />}>
        <AuditContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function AuditContent({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; filter?: string; school?: string; page?: string }>;
}) {
  await requireSuperAdmin();
  const params = await searchParams;
  const supabase = await createClient();

  const page = Math.max(1, Number(params.page ?? "1") || 1);
  const filter = params.filter ?? "all";
  const q = (params.q ?? "").trim();
  const schoolId = params.school && params.school !== "all" ? params.school : null;

  let query = supabase
    .from("audit_logs")
    .select("id, school_id, actor_id, action, entity, entity_id, before, after, created_at", {
      count: "exact",
    })
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);

  if (filter !== "all") query = query.ilike("action", `${filter}%`);
  if (q) query = query.or(`action.ilike.%${q}%,entity.ilike.%${q}%`);
  if (schoolId) query = query.eq("school_id", schoolId);

  const [{ data: logs, count }, { data: schools }] = await Promise.all([
    query,
    supabase.from("schools").select("id, name").order("name"),
  ]);

  const rows = logs ?? [];
  const total = count ?? rows.length;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const actorIds = Array.from(new Set(rows.map((row) => row.actor_id).filter(Boolean) as string[]));
  const actors =
    actorIds.length > 0
      ? (await supabase.from("profiles").select("id, full_name, role").in("id", actorIds)).data ?? []
      : [];
  const actorMap = new Map(actors.map((actor) => [actor.id, actor]));
  const schoolMap = new Map((schools ?? []).map((school) => [school.id, school.name]));

  const buildHref = (next: Record<string, string | number | undefined>) => {
    const search = new URLSearchParams();
    const merged = { q, filter, school: schoolId ?? "all", page, ...next };
    if (merged.q) search.set("q", String(merged.q));
    if (merged.filter && merged.filter !== "all") search.set("filter", String(merged.filter));
    if (merged.school && merged.school !== "all") search.set("school", String(merged.school));
    if (merged.page && Number(merged.page) > 1) search.set("page", String(merged.page));
    const qs = search.toString();
    return `/super-admin/audit-log${qs ? `?${qs}` : ""}`;
  };

  return (
    <div className="space-y-4">
      <form className="flex flex-wrap items-center gap-2" action="/super-admin/audit-log">
        <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            name="q"
            defaultValue={q}
            placeholder="Search action or entity"
            aria-label="Search the audit log"
            className="pl-9"
          />
        </div>
        <div className="relative">
          <Filter
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <select
            name="school"
            defaultValue={schoolId ?? "all"}
            aria-label="Filter by school"
            className="h-9 rounded-md border border-input bg-background pl-9 pr-8 text-sm"
          >
            <option value="all">All schools</option>
            {(schools ?? []).map((school) => (
              <option key={school.id} value={school.id}>
                {school.name}
              </option>
            ))}
          </select>
        </div>
        {filter !== "all" ? <input type="hidden" name="filter" value={filter} /> : null}
        <Button type="submit" variant="secondary">
          Apply
        </Button>
        <span className="ml-auto text-xs text-muted-foreground">
          {total.toLocaleString()} entr{total === 1 ? "y" : "ies"}
        </span>
      </form>

      <div className="flex flex-wrap gap-1.5">
        {FILTERS.map((entry) => (
          <Link
            key={entry.key}
            href={buildHref({ filter: entry.key, page: 1 })}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
              filter === entry.key
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground hover:bg-muted",
            )}
          >
            {entry.label}
          </Link>
        ))}
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] text-sm">
            <thead className="bg-muted/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">When</th>
                <th className="px-4 py-3 font-medium">Action</th>
                <th className="px-4 py-3 font-medium">Entity</th>
                <th className="px-4 py-3 font-medium">Actor</th>
                <th className="px-4 py-3 font-medium">School</th>
                <th className="px-4 py-3 font-medium">Details</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const actor = row.actor_id ? actorMap.get(row.actor_id) : null;
                const details = summarise(row.after ?? row.before);
                return (
                  <tr key={row.id} className="border-t border-border align-top hover:bg-muted/30">
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                      {new Date(row.created_at).toLocaleString("en-GB", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          "inline-block rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold",
                          toneFor(row.action),
                        )}
                      >
                        {row.action}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{row.entity}</p>
                      {row.entity_id ? (
                        <p className="font-mono text-[11px] text-muted-foreground">{row.entity_id.slice(0, 8)}</p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      {actor ? (
                        <>
                          <p className="font-medium">{actor.full_name}</p>
                          <Badge variant="outline" className="mt-0.5 text-[10px]">
                            {actor.role.replace("_", " ").toLowerCase()}
                          </Badge>
                        </>
                      ) : (
                        <span className="text-muted-foreground">system</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {row.school_id ? (schoolMap.get(row.school_id) ?? row.school_id.slice(0, 8)) : "platform"}
                    </td>
                    <td className="max-w-[320px] px-4 py-3">
                      {details ? (
                        <code className="block break-all rounded bg-muted/60 px-2 py-1 font-mono text-[11px] leading-relaxed text-muted-foreground">
                          {details}
                        </code>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center">
                    <ShieldAlert className="mx-auto h-7 w-7 text-muted-foreground" aria-hidden />
                    <p className="mt-2 text-sm text-muted-foreground">
                      Nothing recorded for that filter yet.
                    </p>
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex items-center justify-between text-sm">
        <p className="text-xs text-muted-foreground">
          Page {page} of {pages}
        </p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" asChild disabled={page <= 1}>
            <Link href={buildHref({ page: Math.max(1, page - 1) })} aria-disabled={page <= 1}>
              <ChevronLeft className="h-4 w-4" aria-hidden /> Newer
            </Link>
          </Button>
          <Button variant="outline" size="sm" asChild disabled={page >= pages}>
            <Link href={buildHref({ page: Math.min(pages, page + 1) })} aria-disabled={page >= pages}>
              Older <ChevronRight className="h-4 w-4" aria-hidden />
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
