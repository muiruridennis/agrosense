"use client";

import { useQueries } from "@tanstack/react-query";
import { useMemo } from "react";
import { apiClient } from "@/lib/api/client";
import { useScope } from "@/lib/hooks/useScope";
import { useFlocks } from "@/lib/hooks/useFlocks";
import type {
  VaccinationSchedule,
} from "./use-vaccination-schedules";

export interface FlockVaccinationSummary {
  flockId: string;
  flockName: string;
  flockCurrentCount: number;
  dueToday: VaccinationSchedule[];
  overdue: VaccinationSchedule[];
  missed: VaccinationSchedule[];
  upcoming: VaccinationSchedule[];
  totalSchedules: number;
  isLoading: boolean;
  isError: boolean;
}

export interface FarmVaccinationOverview {
  flockSummaries: FlockVaccinationSummary[];
  totalOverdue: number;
  totalDueToday: number;
  totalMissed: number;
  totalUpcoming: number;
  needsAttention: Array<{
    flockId: string;
    flockName: string;
    schedule: VaccinationSchedule;
    urgency: "overdue" | "today" | "missed";
    daysDelta: number;
  }>;
  isLoading: boolean;
  isError: boolean;
}

function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function daysBetween(fromIso: string, toIso: string): number {
  const from = new Date(`${fromIso}T00:00:00`).getTime();
  const to = new Date(`${toIso}T00:00:00`).getTime();
  return Math.round((to - from) / 86_400_000);
}

export function useFarmVaccinationOverview(): FarmVaccinationOverview {
  const { farmId } = useScope();
  const { data: flocks, isLoading: flocksLoading, isError: flocksError } = useFlocks();

  const scheduleQueries = useQueries({
    queries: (flocks ?? []).map((flock) => ({
      queryKey: ["vaccinations", farmId, flock.id, "schedules"],
      queryFn: async () => {
        const response = await apiClient.get<VaccinationSchedule[]>(
          `/farms/${farmId}/flocks/${flock.id}/vaccinations/schedules`,
        );
        return response.data;
      },
      enabled: Boolean(farmId) && Boolean(flock.id),
      staleTime: 30 * 1000,
    })),
  });

  return useMemo<FarmVaccinationOverview>(() => {
    const today = todayIso();

    const summaries: FlockVaccinationSummary[] = (flocks ?? []).map(
      (flock, index) => {
        const query = scheduleQueries[index];
        const schedules = query?.data ?? [];

        const dueToday: VaccinationSchedule[] = [];
        const overdue: VaccinationSchedule[] = [];
        const missed: VaccinationSchedule[] = [];
        const upcoming: VaccinationSchedule[] = [];

        for (const s of schedules) {
          if (s.status === "pending") {
            if (s.scheduledDate < today) overdue.push(s);
            else if (s.scheduledDate === today) dueToday.push(s);
            else upcoming.push(s);
          } else if (s.status === "missed") {
            missed.push(s);
          }
        }

        overdue.sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate));
        dueToday.sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate));
        upcoming.sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate));
        missed.sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate));

        return {
          flockId: flock.id,
          flockName:
            (flock as any).displayName ?? flock.name ?? flock.id.slice(0, 8),
          flockCurrentCount: flock.currentCount,
          dueToday,
          overdue,
          missed,
          upcoming,
          totalSchedules: schedules.length,
          isLoading: query?.isLoading ?? false,
          isError: query?.isError ?? false,
        };
      },
    );

    // Needs attention: pull overdue + due today + missed across all flocks
    const needsAttention: FarmVaccinationOverview["needsAttention"] = [];
    for (const summary of summaries) {
      for (const s of summary.overdue) {
        needsAttention.push({
          flockId: summary.flockId,
          flockName: summary.flockName,
          schedule: s,
          urgency: "overdue",
          daysDelta: daysBetween(s.scheduledDate, today),
        });
      }
      for (const s of summary.dueToday) {
        needsAttention.push({
          flockId: summary.flockId,
          flockName: summary.flockName,
          schedule: s,
          urgency: "today",
          daysDelta: 0,
        });
      }
      for (const s of summary.missed) {
        needsAttention.push({
          flockId: summary.flockId,
          flockName: summary.flockName,
          schedule: s,
          urgency: "missed",
          daysDelta: daysBetween(s.scheduledDate, today),
        });
      }
    }

    // Sort: overdue first (most days), then due today, then missed (least recent first)
    needsAttention.sort((a, b) => {
      const urgencyRank = { overdue: 0, today: 1, missed: 2 };
      const byUrgency = urgencyRank[a.urgency] - urgencyRank[b.urgency];
      if (byUrgency !== 0) return byUrgency;
      if (a.urgency === "overdue") return b.daysDelta - a.daysDelta;
      return b.daysDelta - a.daysDelta;
    });

    const totalOverdue = summaries.reduce((sum, s) => sum + s.overdue.length, 0);
    const totalDueToday = summaries.reduce((sum, s) => sum + s.dueToday.length, 0);
    const totalMissed = summaries.reduce((sum, s) => sum + s.missed.length, 0);
    const totalUpcoming = summaries.reduce((sum, s) => sum + s.upcoming.length, 0);

    return {
      flockSummaries: summaries,
      totalOverdue,
      totalDueToday,
      totalMissed,
      totalUpcoming,
      needsAttention,
      isLoading:
        flocksLoading || scheduleQueries.some((q) => q.isLoading),
      isError: flocksError || scheduleQueries.some((q) => q.isError),
    };
  }, [flocks, scheduleQueries, flocksLoading, flocksError]);
}