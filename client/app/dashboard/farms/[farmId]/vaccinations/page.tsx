"use client";

import { useMemo } from "react";
import { RefreshCw, Syringe } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

import { useScope } from "@/lib/hooks/useScope";
import { useFarmVaccinationOverview } from "@/lib/hooks/vaccinations/use-farm-vaccination-overview";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { SummaryCards } from "./components/summary-cards";
import { NeedsActionSection } from "./components/needs-action-section";
import { FlockCard } from "./components/flock-card";
import { EmptyState } from "./components/empty-state";

export default function FarmVaccinationsPage() {
  const { farmId } = useScope();
  const queryClient = useQueryClient();

  const overview = useFarmVaccinationOverview();

  const handleRefresh = () => {
    queryClient.invalidateQueries({
      queryKey: ["vaccinations", farmId],
    });
  };

  const sortedFlocks = useMemo(() => {
    // Sort: flocks with overdue first, then due today, then missed, then by name
    return [...overview.flockSummaries].sort((a, b) => {
      const scoreA =
        a.overdue.length * 1000 + a.dueToday.length * 100 + a.missed.length * 10;
      const scoreB =
        b.overdue.length * 1000 + b.dueToday.length * 100 + b.missed.length * 10;
      if (scoreA !== scoreB) return scoreB - scoreA;
      return a.flockName.localeCompare(b.flockName);
    });
  }, [overview.flockSummaries]);

  if (!farmId) {
    return (
      <div className="p-6">
        <p className="text-sm text-muted-foreground">
          Select a farm to view vaccinations.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold">
            <Syringe className="h-6 w-6 text-primary" />
            Vaccinations
          </h1>
          <p className="text-sm text-muted-foreground">
            Vaccination status across all flocks on this farm.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleRefresh}
          disabled={overview.isLoading}
        >
          <RefreshCw
            className={`mr-1.5 h-4 w-4 ${overview.isLoading ? "animate-spin" : ""}`}
          />
          Refresh
        </Button>
      </div>

      {/* Summary cards */}
      {overview.isLoading ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Card key={i} className="p-4">
              <Skeleton className="h-8 w-8 rounded-md" />
              <Skeleton className="mt-3 h-3 w-16" />
              <Skeleton className="mt-1 h-7 w-12" />
            </Card>
          ))}
        </div>
      ) : (
        <SummaryCards
          overdue={overview.totalOverdue}
          dueToday={overview.totalDueToday}
          missed={overview.totalMissed}
          upcoming={overview.totalUpcoming}
        />
      )}

      {/* Empty state if no flocks at all */}
      {!overview.isLoading && overview.flockSummaries.length === 0 && (
        <EmptyState farmId={farmId} />
      )}

      {/* Needs attention + all flocks (only if there are flocks) */}
      {overview.flockSummaries.length > 0 && (
        <>
          <NeedsActionSection
            farmId={farmId}
            items={overview.needsAttention}
            isLoading={overview.isLoading}
          />

          <div>
            <h2 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              All flocks
              <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] tabular-nums">
                {overview.flockSummaries.length}
              </span>
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {sortedFlocks.map((summary) => (
                <FlockCard
                  key={summary.flockId}
                  farmId={farmId}
                  summary={summary}
                />
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}