// app/dashboard/components/portfolio/DashboardHeader.tsx
//
// Title, freshness and the period control.
//
// The shell's top bar owns the page <h1> and the app-wide farm switcher, so
// this uses an <h2>. The period control goes in as `children`; it shows the
// periods the backend resolved, so this header no longer lists its own windows.
//
// A hairline bottom border marks where the header ends and the dashboard
// content begins, so the two don't visually blur together.

"use client";

import { RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { PortfolioResponse } from "@/types/portfolio";
import { FARM_TIME_ZONE_LABEL, formatClock } from "@/lib/dashboard/dates";

export function DashboardHeader({
  data,
  onRefresh,
  isFetching,
  children,
}: {
  data: PortfolioResponse;
  onRefresh: () => void;
  isFetching: boolean;
  /** The period control. */
  children?: React.ReactNode;
}) {
  const isPortfolio = data.scope.kind === "portfolio";

  return (
    <header className="flex flex-col gap-4 border-b border-border pb-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0 space-y-3">
        <div>
          <h2 className="truncate text-2xl font-semibold tracking-tight text-foreground">
            {isPortfolio ? "Portfolio overview" : (data.scope.farmName ?? "Farm")}
          </h2>
          <p className="mt-1 text-sm text-foreground-muted">
            Updated {formatClock(data.generatedAt)} {FARM_TIME_ZONE_LABEL}
          </p>
        </div>
        {children}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={onRefresh}
          disabled={isFetching}
          aria-label={isFetching ? "Refreshing dashboard" : "Refresh dashboard"}
          className="size-9"
        >
          <RefreshCw
            className={cn("size-4", isFetching && "animate-spin")}
            aria-hidden
          />
        </Button>
      </div>
    </header>
  );
}