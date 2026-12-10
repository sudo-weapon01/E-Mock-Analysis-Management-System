"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { GraduationCap, LogOut, Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { SCHOOL_NAV, SUPER_ADMIN_NAV } from "@/components/layout/nav";
import { logout } from "@/lib/auth/actions";
import type { ProfileRole } from "@/lib/supabase/database.types";

/**
 * Phone / tablet navigation. The desktop sidebar is hidden below `lg`, so this
 * drawer carries the same items — without it the app has no navigation at all
 * on a small screen.
 */
export function MobileNav({
  variant,
  title,
  subtitle,
  termBadge,
  role,
}: {
  variant: "school" | "super-admin";
  title: string;
  subtitle?: string | null;
  termBadge?: string | null;
  role?: ProfileRole;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const isSuper = variant === "super-admin";
  const items = (isSuper ? SUPER_ADMIN_NAV : SCHOOL_NAV).filter(
    (item) => !item.adminOnly || role === "ADMIN",
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Open navigation menu"
          className={cn("lg:hidden", isSuper && "text-slate-100 hover:bg-slate-800 hover:text-white")}
        >
          <Menu className="h-5 w-5" />
        </Button>
      </DialogTrigger>
      <DialogContent position="left" hideClose className="gap-0 lg:hidden">
        <DialogTitle className="sr-only">Main navigation</DialogTitle>

        <div className="flex items-center gap-3 border-b px-4 py-4">
          <div
            className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
              isSuper ? "bg-slate-900 text-accent" : "bg-primary text-primary-foreground",
            )}
          >
            <GraduationCap className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold leading-tight">{title}</p>
            {subtitle ? <p className="truncate text-xs text-muted-foreground">{subtitle}</p> : null}
          </div>
          <DialogClose asChild>
            <Button variant="ghost" size="icon" aria-label="Close navigation menu">
              <X className="h-4 w-4" />
            </Button>
          </DialogClose>
        </div>

        {termBadge ? (
          <div className="px-4 pt-3">
            <Badge variant="gold" className="w-full justify-center">
              {termBadge}
            </Badge>
          </div>
        ) : null}

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-3" aria-label="Main navigation">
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
                onClick={() => setOpen(false)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t p-3">
          <form action={logout}>
            <Button type="submit" variant="destructive" className="w-full justify-center">
              <LogOut className="h-4 w-4" /> Logout
            </Button>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
