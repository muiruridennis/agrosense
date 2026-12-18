// app/dashboard/components/layout/topbar/TopBarUserMenu.tsx
"use client";

import Link from "next/link";
import { useAuth } from "@/providers/auth-provider";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

export function TopBarUserMenu() {
  const { user } = useAuth();

  const initials =
    user?.fullName
      ?.split(/\s+/)
      .slice(0, 2)
      .map((n: string) => n[0])
      .join("")
      .toUpperCase() ?? "U";

  return (
    <Link
      href="/dashboard/settings/profile"
      aria-label="Open profile"
      className="ml-1 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Avatar className="h-8 w-8 border border-border">
        <AvatarFallback className="bg-primary/10 text-xs font-bold text-primary">
          {initials}
        </AvatarFallback>
      </Avatar>
    </Link>
  );
}
