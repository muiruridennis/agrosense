// app/dashboard/components/layout/user-profile/UserProfile.tsx
"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, CircleHelp, LogOut, Settings, Shield, Sparkles, User, Users } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/providers/auth-provider";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface UserProfileProps {
  collapsed: boolean;
  onMobileClose?: () => void;
}

export function UserProfile({ collapsed, onMobileClose }: UserProfileProps) {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const initials = useMemo(() => {
    const name = user?.fullName?.trim();
    if (!name) return "U";
    return name
      .split(/\s+/)
      .slice(0, 2)
      .map((part: string) => part[0])
      .join("")
      .toUpperCase();
  }, [user?.fullName]);

  const firstName = user?.fullName?.split(/\s+/)[0] ?? "User";
  const isPro = user?.plan === "pro" || user?.plan === "enterprise";
  const role = user?.role ?? "Farm Owner";

  const handleLogout = async () => {
    try {
      await logout();
      toast.success("Logged out successfully");
      router.push("/login");
    } catch {
      toast.error("Failed to log out");
    }
  };

  // ── Collapsed View ──
  if (collapsed) {
    return (
      <div className="border-t border-border px-2 py-3">
        <div className="group relative flex justify-center">
          <button
            type="button"
            aria-label={`${user?.fullName ?? "User"} account menu`}
            className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => setIsDropdownOpen((value) => !value)}
          >
            <Avatar className="h-9 w-9 border border-border">
              <AvatarFallback className="bg-primary/10 text-xs font-bold text-primary">{initials}</AvatarFallback>
            </Avatar>
          </button>

          {/* ✅ Fixed: Dropdown with visible background */}
          {isDropdownOpen && (
            <div className="absolute bottom-0 left-full z-[9999] ml-3">
              <DropdownMenu open={isDropdownOpen} onOpenChange={setIsDropdownOpen}>
                <DropdownMenuTrigger asChild>
                  <span />
                </DropdownMenuTrigger>
                <DropdownMenuPortal>
                  <DropdownMenuContent
                    align="start"
                    side="right"
                    sideOffset={8}
                    className={cn(
                      "w-56",
                      // ✅ VISIBLE: Light background + dark border + shadow
                      "bg-white dark:bg-[#111827]",
                      "border border-gray-200 dark:border-gray-700",
                      "shadow-2xl shadow-black/20 dark:shadow-black/50"
                    )}
                    forceMount
                  >
                    <DropdownMenuLabel className="font-normal">
                      <p className="text-sm font-semibold text-foreground">{user?.fullName ?? "User"}</p>
                      <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator className="bg-border" />
                    {/* <DropdownMenuItem asChild>
                      <Link href="/dashboard/settings/profile" onClick={() => setIsDropdownOpen(false)}>
                        <User className="mr-2 h-4 w-4" />
                        Profile
                      </Link>
                    </DropdownMenuItem> */}
                    <DropdownMenuItem asChild>
                      <Link href="/dashboard/settings" onClick={() => setIsDropdownOpen(false)}>
                        <Settings className="mr-2 h-4 w-4" />
                        Settings
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator className="bg-border" />
                    <DropdownMenuItem
                      onClick={handleLogout}
                      className="text-destructive focus:text-destructive focus:bg-destructive/10"
                    >
                      <LogOut className="mr-2 h-4 w-4" />
                      Sign out
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenuPortal>
              </DropdownMenu>
            </div>
          )}

          <span
            aria-hidden="true"
            className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-background-elevated bg-success"
          />
        </div>
      </div>
    );
  }

  // ── Expanded View ──
  return (
    <div className="border-t border-border p-3">
      <DropdownMenu open={isDropdownOpen} onOpenChange={setIsDropdownOpen}>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className={cn(
              "flex w-full items-center gap-3 rounded-xl p-2 text-left",
              "transition-colors hover:bg-muted",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            )}
          >
            <span className="relative shrink-0">
              <Avatar className="h-9 w-9 border border-border">
                <AvatarFallback className="bg-primary/10 text-xs font-bold text-primary">{initials}</AvatarFallback>
              </Avatar>
              <span
                aria-hidden="true"
                className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-background-elevated bg-success"
              />
            </span>

            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2">
                <span className="truncate text-sm font-semibold text-foreground">{firstName}</span>
                {isPro && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-accent/10 px-1.5 py-0.5 text-[9px] font-bold text-accent-dark">
                    <Sparkles className="h-2.5 w-2.5" />
                    PRO
                  </span>
                )}
              </span>
              <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">{role}</span>
            </span>

            <ChevronDown
              className={cn(
                "h-4 w-4 shrink-0 text-muted-foreground",
                "transition-transform duration-150",
                isDropdownOpen && "rotate-180"
              )}
            />
          </button>
        </DropdownMenuTrigger>

        {/* ✅ Fixed: Dropdown with visible background */}
        <DropdownMenuPortal>
          <DropdownMenuContent
            align="end"
            side="top"
            sideOffset={8}
            className={cn(
              "w-60 z-[9999]",
              // ✅ VISIBLE: Light background + dark border + shadow
              "bg-white dark:bg-[#111827]",
              "border border-gray-200 dark:border-gray-700",
              "shadow-2xl shadow-black/20 dark:shadow-black/50"
            )}
            forceMount
          >
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col gap-1">
                <p className="text-sm font-semibold text-foreground">{user?.fullName ?? "User"}</p>
                <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
              </div>
            </DropdownMenuLabel>

            <DropdownMenuSeparator className="bg-border" />

            <DropdownMenuItem asChild>
              <Link href="/dashboard/settings/profile" onClick={() => setIsDropdownOpen(false)}>
                <User className="mr-2 h-4 w-4" />
                Profile
              </Link>
            </DropdownMenuItem>

            <DropdownMenuItem asChild>
              <Link href="/dashboard/team" onClick={() => setIsDropdownOpen(false)}>
                <Users className="mr-2 h-4 w-4" />
                Team
              </Link>
            </DropdownMenuItem>

            <DropdownMenuItem asChild>
              <Link href="/dashboard/settings/" onClick={() => setIsDropdownOpen(false)}>
                <Settings className="mr-2 h-4 w-4" />
                Settings
              </Link>
            </DropdownMenuItem>

            <DropdownMenuItem asChild>
              <Link href="/dashboard/help" onClick={() => setIsDropdownOpen(false)}>
                <CircleHelp className="mr-2 h-4 w-4" />
                Help & Support
              </Link>
            </DropdownMenuItem>

            {isPro && (
              <>
                <DropdownMenuSeparator className="bg-border" />
                <DropdownMenuItem asChild>
                  <Link href="/billing" onClick={() => setIsDropdownOpen(false)}>
                    <Shield className="mr-2 h-4 w-4" />
                    Billing
                  </Link>
                </DropdownMenuItem>
              </>
            )}

            <DropdownMenuSeparator className="bg-border" />

            <DropdownMenuItem
              onClick={handleLogout}
              className="text-destructive focus:bg-destructive/10 focus:text-destructive"
            >
              <LogOut className="mr-2 h-4 w-4" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenuPortal>
      </DropdownMenu>
    </div>
  );
}