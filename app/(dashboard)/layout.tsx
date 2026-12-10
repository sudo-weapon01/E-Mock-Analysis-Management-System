import { redirect } from "next/navigation";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { requireSession } from "@/lib/auth/guards";
import { issueGateCookie } from "@/lib/auth/session-cookie";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { profile, school } = await requireSession();

  // Refresh the short-lived gate cookie used by score-writing server actions.
  await issueGateCookie();

  if (profile.role === "SUPER_ADMIN") redirect("/super-admin");
  if (!school) redirect("/login");

  // Current term badge for the top bar / sidebar.
  const supabase = await createClient();
  const { data: term } = await supabase
    .from("terms")
    .select("name, academic_year_id")
    .eq("school_id", school.id)
    .eq("is_current", true)
    .maybeSingle();

  let termBadge: string | null = null;
  if (term) {
    const { data: year } = await supabase
      .from("academic_years")
      .select("name")
      .eq("id", term.academic_year_id)
      .maybeSingle();
    termBadge = year ? `${term.name} · ${year.name}` : term.name;
  }

  return (
    <div className="flex min-h-screen bg-muted/30">
      <Sidebar
        variant="school"
        title={school.name}
        subtitle={school.motto ?? "Better analysis, brighter future."}
        termBadge={termBadge}
        role={profile.role}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          schoolName={school.name}
          schoolLogoUrl={school.logo}
          termBadge={termBadge}
          fullName={profile.full_name || "User"}
          email={(await supabase.auth.getUser()).data.user?.email ?? ""}
          role={profile.role}
        />
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
