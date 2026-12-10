"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ChevronsLeft, LogOut, GraduationCap } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SCHOOL_NAV, SUPER_ADMIN_NAV, type NavItem } from "@/components/layout/nav";
import type { ProfileRole } from "@/lib/supabase/database.types";
import { logout } from "@/lib/auth/actions";

interface SidebarShellProps {
  variant: "school" | "super-admin";
  title: string;
  subtitle?: string;
  /** e.g. "Term 1 · 2026/2027" */
  termBadge?: string | null;
  role?: ProfileRole;
}

export function Sidebar({ variant, title, subtitle, termBadge, role }: SidebarShellProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const items: NavItem[] = (variant === "school" ? SCHOOL_NAV : SUPER_ADMIN_NAV).filter(
    (item) => !item.adminOnly || role === "ADMIN",
  );
  const isSuper = variant === "super-admin";

  return (
    <aside
      className={cn(
        "sticky top-0 hidden h-screen shrink-0 flex-col border-r transition-all duration-200 lg:flex",
        collapsed ? "w-[68px]" : "w-64",
        isSuper ? "bg-slate-900 text-slate-100 border-slate-800" : "bg-card",
      )}
    >
      {/* Brand */}
      <div
        className={cn(
          "flex items-center gap-3 border-b px-4 py-4",
          isSuper ? "border-slate-800" : "border-border",
        )}
      >
        <div
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
            isSuper ? "bg-accent text-slate-900" : "bg-primary text-primary-foreground",
          )}
        >
          <GraduationCap className="h-5 w-5" />
        </div>
        {!collapsed && (
          <div className="min-w-0">
            <p className="truncate text-sm font-bold leading-tight">{title}</p>
            {subtitle ? (
              <p
                className={cn(
                  "truncate text-xs",
                  isSuper ? "text-slate-400" : "text-muted-foreground",
                )}
              >
                {subtitle}
              </p>
            ) : null}
          </div>
        )}
      </div>

      {!collapsed && termBadge && !isSuper ? (
        <div className="px-4 pt-3">
          <Badge variant="gold" className="w-full justify-center">
            {termBadge}
          </Badge>
        </div>
      ) : null}

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Main navigation">
        {items.map((item) => {
          const active =
            item.href === "/super-admin"
              ? pathname === "/super-admin"
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              title={collapsed ? item.label : undefined}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                active
                  ? isSuper
                    ? "bg-accent text-slate-900"
                    : "bg-primary text-primary-foreground shadow-sm"
                  : isSuper
                    ? "text-slate-300 hover:bg-slate-800 hover:text-white"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                collapsed && "justify-center px-0",
              )}
              aria-current={active ? "page" : undefined}
            >
              <Icon className="h-5 w-5 shrink-0" />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Footer: collapse toggle + Logout (red button) */}
      <div
        className="space-y-2 border-t p-3"
        style={{ borderColor: isSuper ? "#1e293b" : undefined }}
      >
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setCollapsed((c) => !c)}
          className={cn(
            "w-full justify-center",
            isSuper && "text-slate-400 hover:bg-slate-800 hover:text-white",
          )}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          <ChevronsLeft className={cn("h-4 w-4 transition-transform", collapsed && "rotate-180")} />
          {!collapsed && "Collapse"}
        </Button>
        <form action={logout}>
          <Button
            type="submit"
            variant="destructive"
            className={cn("w-full justify-center", collapsed && "px-0")}
            aria-label="Logout"
          >
            <LogOut className="h-4 w-4" />
            {!collapsed && "Logout"}
          </Button>
        </form>
      </div>
    </aside>
  );
}
