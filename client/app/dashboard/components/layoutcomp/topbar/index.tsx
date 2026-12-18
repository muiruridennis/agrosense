// app/dashboard/components/layout/topbar/index.tsx
"use client";

import Link from "next/link";
import { Bell, HelpCircle, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { TopBarUserMenu } from "./TopBarUserMenu";
import { TopBarScopeSelector } from "./TopBarScopeSelector";

interface TopBarProps {
  onMenuClick: () => void;
  pageTitle: string;
}

export function TopBar({ onMenuClick, pageTitle }: TopBarProps) {
  return (
    <header
      className={cn(
        "sticky top-0 z-30 flex shrink-0 items-center",
        "h-16",
        "border-b border-border",
        "bg-background-elevated/95 backdrop-blur-md",
        "px-4 sm:px-6"
      )}
    >
      {/* Mobile menu */}
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={onMenuClick}
        aria-label="Open navigation"
        className="mr-2 h-9 w-9 lg:hidden"
      >
        <Menu className="h-5 w-5" />
      </Button>

      {/* Page title */}
      <h1 className="text-sm font-semibold text-foreground">{pageTitle}</h1>

      {/* Right side */}
      <div className="ml-auto flex items-center gap-1.5">
        {/* ✅ Farm scope selector */}
        <TopBarScopeSelector />

        <span aria-hidden="true" className="mx-1 hidden h-5 w-px bg-border sm:block" />

        {/* Notifications */}
        <Button asChild variant="ghost" size="icon" aria-label="Notifications" className="relative h-9 w-9">
          <Link href="/dashboard/notifications">
            <Bell className="h-[18px] w-[18px]" strokeWidth={1.8} />
            <span aria-hidden="true" className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-accent" />
          </Link>
        </Button>

        {/* Help */}
        <Button asChild variant="ghost" size="icon" aria-label="Help" className="hidden h-9 w-9 sm:inline-flex">
          <Link href="/dashboard/help">
            <HelpCircle className="h-[18px] w-[18px]" strokeWidth={1.8} />
          </Link>
        </Button>

        {/* User */}
        <TopBarUserMenu />
      </div>
    </header>
  );
}