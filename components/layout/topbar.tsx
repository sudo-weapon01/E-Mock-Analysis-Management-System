"use client";

import Image from "next/image";
import Link from "next/link";
import { LifeBuoy, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { OnlineStatus } from "@/components/layout/online-status";
import { UserMenu } from "@/components/layout/user-menu";
import { MobileNav } from "@/components/layout/mobile-nav";
import type { ProfileRole } from "@/lib/auth/roles";

interface TopbarProps {
  variant?: "school" | "super-admin";
  schoolName: string;
  schoolLogoUrl: string | null;
  termBadge: string | null;
  fullName: string;
  email: string;
  role: ProfileRole;
}
export function Topbar({
  variant = "school",
  schoolName,
  schoolLogoUrl,
  termBadge,
  fullName,
  email,
  role,
}: TopbarProps) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-card/95 px-3 backdrop-blur supports-[backdrop-filter]:bg-card/80 sm:px-4">
      {/* Phone / tablet navigation (the desktop sidebar is hidden below lg) */}
      <MobileNav
        variant={variant}
        title={variant === "super-admin" ? "Platform Control" : schoolName}
        subtitle={variant === "super-admin" ? "E-Mock Software Owner" : termBadge}
        termBadge={variant === "school" ? termBadge : null}
        role={role}
      />

      <div className="flex min-w-0 items-center gap-3">
        {schoolLogoUrl ? (
          <Image
            src={schoolLogoUrl}
            alt={`${schoolName} logo`}
            width={32}
            height={32}
            className="h-8 w-8 rounded-lg object-cover"
            unoptimized
          />
        ) : (
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground">
            {schoolName.charAt(0).toUpperCase()}
          </div>
        )}
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{schoolName}</p>
          {termBadge ? <p className="truncate text-xs text-muted-foreground">{termBadge}</p> : null}
        </div>
      </div>

      <div className="ml-auto hidden flex-1 items-center justify-end gap-2 md:flex">
        <form
          action={variant === "super-admin" ? "/super-admin/schools" : "/students"}
          method="get"
          role="search"
          className="relative w-full max-w-xs"
        >
          <Search
            className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="search"
            name={variant === "super-admin" ? undefined : "search"}
            placeholder={variant === "super-admin" ? "Find a school…" : "Search students…"}
            className="pl-8"
            aria-label={variant === "super-admin" ? "Search schools" : "Search students"}
          />
        </form>
        <OnlineStatus />
        <Link
          href="/help"
          aria-label="Help and support"
          title="Help and support"
          className="rounded-xl p-2 text-muted-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <LifeBuoy className="h-5 w-5" />
        </Link>
        <UserMenu fullName={fullName} role={role} email={email} />
      </div>

      {/* Compact mobile cluster */}
      <div className="ml-auto flex items-center gap-2 md:hidden">
        <OnlineStatus />
        <UserMenu fullName={fullName} role={role} email={email} />
      </div>
    </header>
  );
}
