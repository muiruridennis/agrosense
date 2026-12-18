"use client";

import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowRight, Bird } from "lucide-react";
import type { FlockVaccinationSummary } from "@/lib/hooks/vaccinations/use-farm-vaccination-overview";

interface FlockCardProps {
  farmId: string;
  summary: FlockVaccinationSummary;
}

export function FlockCard({ farmId, summary }: FlockCardProps) {
  const router = useRouter();

  const hasOverdue = summary.overdue.length > 0;
  const hasDueToday = summary.dueToday.length > 0;
  const hasMissed = summary.missed.length > 0;
  const hasUpcoming = summary.upcoming.length > 0;
  const hasNothing =
    !hasOverdue && !hasDueToday && !hasMissed && !hasUpcoming;

  return (
    <Card
      className={`group flex flex-col p-4 transition-colors hover:border-primary/40 ${
        hasOverdue ? "border-rose-300 bg-rose-50/20" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold">
            {summary.flockName}
          </h3>
          <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
            <Bird className="h-3 w-3" />
            {summary.flockCurrentCount.toLocaleString()} birds
          </p>
        </div>
      </div>

      <div className="mt-3 flex-1 space-y-1">
        {hasOverdue && (
          <p className="text-xs font-medium text-rose-700">
            {summary.overdue.length} overdue
          </p>
        )}
        {hasDueToday && (
          <p className="text-xs font-medium text-amber-700">
            {summary.dueToday.length} due today
          </p>
        )}
        {hasMissed && (
          <p className="text-xs font-medium text-orange-700">
            {summary.missed.length} missed
          </p>
        )}
        {hasUpcoming && (
          <p className="text-xs text-muted-foreground">
            {summary.upcoming.length} upcoming
          </p>
        )}
        {hasNothing && (
          <p className="text-xs text-muted-foreground">
            No vaccination schedules yet
          </p>
        )}
      </div>

      <Button
        variant="outline"
        size="sm"
        className="mt-3 w-full justify-between"
        onClick={() =>
          router.push(
            `/dashboard/farms/${farmId}/flocks/${summary.flockId}/vaccinations`,
          )
        }
      >
        Open vaccinations
        <ArrowRight className="h-3.5 w-3.5" />
      </Button>
    </Card>
  );
}