import { Sidebar } from "@/components/layout/sidebar";
import { MobileNav } from "@/components/layout/mobile-nav";
import { requireSuperAdmin } from "@/lib/auth/guards";

export const dynamic = "force-dynamic";

export default async function SuperAdminLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireSuperAdmin();

  return (
    <div className="flex min-h-screen bg-slate-100 dark:bg-slate-950">
      <Sidebar variant="super-admin" title="Platform Control" subtitle="E-Mock Software Owner" />
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Dark slate header marks platform mode (Section 8) */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-800 bg-slate-900 px-3 text-slate-100 sm:px-6">
          <div className="flex items-center gap-2">
            <MobileNav
              variant="super-admin"
              title="Platform Control"
              subtitle="E-Mock Software Owner"
              role="SUPER_ADMIN"
            />
            <span className="rounded-md bg-accent px-2 py-0.5 text-xs font-bold text-slate-900">
              SUPER ADMIN
            </span>
            <span className="text-sm text-slate-400">All-schools platform management</span>
          </div>
          <span className="text-sm font-medium">{profile.full_name || "Super Admin"}</span>
        </header>
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
