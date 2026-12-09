"use client";

import Image from "next/image";
import { Bell, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { OnlineStatus } from "@/components/layout/online-status";
import { UserMenu } from "@/components/layout/user-menu";
import type { ProfileRole } from "@/lib/auth/roles";

interface TopbarProps {
  schoolName: string;
  schoolLogoUrl: string | null;
  termBadge: string | null;
  fullName: string;
  email: string;
  role: ProfileRole;
}
export function Topbar({
  schoolName,
  schoolLogoUrl,
  termBadge,
  fullName,
  email,
  role,
}: TopbarProps) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-card/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-card/80">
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

      <div className="ml-auto hidden flex-1 items-center gap-2 md:flex">
        <div className="relative w-full max-w-xs">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input type="search" placeholder="Search…" className="pl-8" aria-label="Search" />
        </div>
        <OnlineStatus />
        <button
          type="button"
          aria-label="Notifications"
          className="relative rounded-xl p-2 text-muted-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Bell className="h-5 w-5" />
          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-accent" />
        </button>
        <UserMenu fullName={fullName} role={role} email={email} />
      </div>

      {/* Compact mobile cluster */}
      <div className="flex items-center gap-2 md:hidden">
        <OnlineStatus />
        <UserMenu fullName={fullName} role={role} email={email} />
      </div>
    </header>
  );
}
