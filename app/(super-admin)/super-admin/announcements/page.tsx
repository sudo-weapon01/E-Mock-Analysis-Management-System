import { Suspense } from "react";
import type { Metadata } from "next";
import { Megaphone } from "lucide-react";
import { requireSuperAdmin } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/dashboard/page-header";
import { SkeletonBlock } from "@/components/ui/loading";
import {
  AnnouncementsManager,
  type AnnouncementRow,
} from "@/components/super-admin/announcements-manager";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Announcements — Super Admin" };

export default function SuperAdminAnnouncementsPage() {
  return (
    <div className="space-y-5">
      <PageHeader
        title="Announcements"
        subtitle="Broadcast changes to every school, or target specific schools. Messages appear as banners on their dashboards."
        icon={<Megaphone className="h-6 w-6" />}
        variant="aurora"
      />
      <Suspense fallback={<SkeletonBlock className="h-64 w-full rounded-3xl" />}>
        <AnnouncementsContent />
      </Suspense>
    </div>
  );
}

async function AnnouncementsContent() {
  await requireSuperAdmin();
  const supabase = await createClient();

  const [{ data: announcements }, { data: schools }] = await Promise.all([
    supabase
      .from("announcements")
      .select("id, title, body, type, starts_at, ends_at, target_school_ids, created_at, created_by")
      .order("created_at", { ascending: false })
      .limit(60),
    supabase.from("schools").select("id, name").order("name"),
  ]);

  const creators = await Promise.all(
    Array.from(new Set((announcements ?? []).map((row) => row.created_by).filter(Boolean) as string[])).map(
      async (id) => {
        const { data } = await supabase.from("profiles").select("id, full_name").eq("id", id).maybeSingle();
        return [id, data?.full_name ?? null] as const;
      },
    ),
  );
  const creatorName = new Map(creators);

  const rows: AnnouncementRow[] = (announcements ?? []).map((row) => ({
    id: row.id,
    title: row.title,
    body: row.body,
    type: row.type as AnnouncementRow["type"],
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    targetCount: row.target_school_ids?.length ?? 0,
    createdByName: row.created_by ? (creatorName.get(row.created_by) ?? null) : null,
  }));

  return (
    <AnnouncementsManager
      rows={rows}
      schoolOptions={(schools ?? []).map((school) => ({ id: school.id, name: school.name }))}
    />
  );
}
