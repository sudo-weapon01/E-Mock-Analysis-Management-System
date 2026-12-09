"use client";

import { ChevronDown, LogOut, Settings, User } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ROLE_LABELS, type ProfileRole } from "@/lib/auth/roles";
import { logout } from "@/lib/auth/actions";

interface UserMenuProps {
  fullName: string;
  role: ProfileRole;
  email: string;
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}

export function UserMenu({ fullName, role, email }: UserMenuProps) {
  return (
    <>
      {/* Hidden logout form (server action) — the dropdown item submits it */}
      <form id="topbar-logout-form" action={logout} className="hidden" />
      <DropdownMenu>
        <DropdownMenuTrigger className="flex items-center gap-2 rounded-xl px-2 py-1.5 text-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring">
          <Avatar className="h-8 w-8">
            <AvatarFallback>{initials(fullName) || "?"}</AvatarFallback>
          </Avatar>
          <span className="hidden max-w-[140px] truncate font-medium md:inline">{fullName}</span>
          <ChevronDown className="h-4 w-4 text-muted-foreground" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <DropdownMenuLabel className="font-normal">
            <p className="truncate text-sm font-semibold">{fullName}</p>
            <p className="truncate text-xs text-muted-foreground">{email}</p>
            <Badge variant="secondary" className="mt-1.5">
              {ROLE_LABELS[role]}
            </Badge>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <a href="/settings">
              <Settings /> Settings
            </a>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <a href="/settings#profile">
              <User /> My profile
            </a>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="text-destructive focus:text-destructive"
            onSelect={() => {
              const form = document.getElementById("topbar-logout-form") as HTMLFormElement | null;
              form?.requestSubmit();
            }}
          >
            <LogOut /> Logout
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
