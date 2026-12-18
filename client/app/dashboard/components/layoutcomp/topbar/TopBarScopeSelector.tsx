// app/dashboard/components/layout/topbar/TopBarScopeSelector.tsx
"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Check, ChevronDown, Globe, House, Plus } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useFarms } from "@/lib/hooks/useFarms";
import { useScope } from "@/lib/hooks/useScope";
import { cn } from "@/lib/utils";

import {
  farmIdFromPath,
  pathForAllFarms,
  pathForFarm,
  scopeModeFor,
} from "../scope-routes";

export function TopBarScopeSelector() {
  const router = useRouter();
  const pathname = usePathname() ?? "";
  const searchParams = useSearchParams();
  const { data: farms, isLoading } = useFarms();
  const { scope } = useScope();

  const mode = scopeModeFor(pathname);

  // Account pages (profile, notifications, help, the farm list) have no farm
  // scope, so there is nothing to switch and the control would only lead to
  // pages that do not exist.
  if (mode === "none") return null;

  if (!isLoading && (!farms || farms.length === 0)) return null;

  if (!isLoading && farms?.length === 1) {
    return (
      <div className="flex items-center gap-2 rounded-lg px-2.5 py-2">
        <House className="h-4 w-4 text-primary" aria-hidden />
        <span className="text-xs font-medium text-foreground">
          {farms[0].name}
        </span>
      </div>
    );
  }

  // The farm the page is showing. useScope may only read the path, so on the
  // dashboard (?farmId=) the URL is the truth, not the hook.
  const activeFarmId =
    farmIdFromPath(pathname) ??
    (mode === "optional" ? searchParams.get("farmId") : null) ??
    (scope.type === "farm" ? scope.farmId : null);

  const currentFarm = activeFarmId
    ? farms?.find((farm) => farm.id === activeFarmId)
    : null;
  const isAllFarms = !activeFarmId;

  const navigateToFarm = (farmId: string) => {
    const to = pathForFarm(pathname, farmId, searchParams);
    if (to) router.push(to);
  };

  const navigateToAllFarms = () => {
    const to = pathForAllFarms(pathname, searchParams);
    if (to) router.push(to);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Switch farm"
          className={cn(
            "flex items-center gap-2 rounded-lg px-2.5 py-2",
            "text-left transition-colors hover:bg-muted",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          )}
        >
          {isAllFarms ? (
            <Globe className="h-4 w-4 text-primary" aria-hidden />
          ) : (
            <House className="h-4 w-4 text-primary" aria-hidden />
          )}
          <span className="max-w-[180px] truncate text-xs font-medium text-foreground">
            {isAllFarms ? "All Farms" : (currentFarm?.name ?? "Select a farm")}
          </span>
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="start" className="w-64">
        <DropdownMenuItem
          onSelect={navigateToAllFarms}
          className={cn(
            "flex cursor-pointer items-center gap-3",
            isAllFarms && "bg-primary/10 text-primary",
          )}
        >
          <Globe className="h-4 w-4 shrink-0" aria-hidden />
          <div className="flex-1">
            <span className="text-sm font-medium">All Farms</span>
            <p className="text-xs text-muted-foreground">Portfolio overview</p>
          </div>
          {isAllFarms && <Check className="h-4 w-4 shrink-0 text-primary" aria-hidden />}
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">
          Your Farms
        </DropdownMenuLabel>

        {farms?.map((farm) => {
          const isActive = farm.id === activeFarmId;
          return (
            <DropdownMenuItem
              key={farm.id}
              onSelect={() => navigateToFarm(farm.id)}
              className={cn(
                "flex cursor-pointer items-center gap-3",
                isActive && "bg-primary/10 text-primary",
              )}
            >
              <House className="h-4 w-4 shrink-0" aria-hidden />
              <div className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">
                  {farm.name}
                </span>
                <p className="truncate text-xs text-muted-foreground">
                  {farm.location || "No location set"}
                </p>
              </div>
              {isActive && <Check className="h-4 w-4 shrink-0 text-primary" aria-hidden />}
            </DropdownMenuItem>
          );
        })}

        <DropdownMenuSeparator />

        <DropdownMenuItem asChild>
          <Link
            href="/dashboard/farms"
            className="flex cursor-pointer items-center gap-3"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden />
            <span className="text-sm">Manage farms</span>
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}