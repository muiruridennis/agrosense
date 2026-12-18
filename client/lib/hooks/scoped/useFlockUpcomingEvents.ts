// lib/hooks/scoped/useFlockUpcomingEvents.ts
"use client";

import { useQueries } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { flockKeys } from "@/lib/query-keys";

const MAX_FLOCKS = 10;
const LOOKAHEAD_DAYS = 30;

export interface UpcomingEvent {
  flockId: string;
  scheduleId: string;
  vaccineName: string;
  targetDisease: string | null;
  scheduledDate: string;
  daysUntil: number;
}

/**
 * Batch-fetch upcoming vaccination schedules for multiple flocks.
 * Capped at MAX_FLOCKS, 30-day lookahead.
 */
export function useFlockUpcomingEvents(
  farmId: string,
  flockIds: string[],
): {
  events: UpcomingEvent[];
  isLoading: boolean;
  isTruncated: boolean;
} {
  const capped = flockIds.slice(0, MAX_FLOCKS);
  const isTruncated = flockIds.length > MAX_FLOCKS;

  const queries = useQueries({
    queries: capped.map((flockId) => ({
      queryKey: [...flockKeys.detail(flockId), "upcoming", LOOKAHEAD_DAYS],
      queryFn: async () => {
        const envelope = await apiClient.get<any[]>(
          `/farms/${farmId}/poultry/flocks/${flockId}/vaccinations/schedules/upcoming`,
          { days: LOOKAHEAD_DAYS },
        );
        return envelope.data ?? [];
      },
      enabled: !!farmId && !!flockId,
      staleTime: 5 * 60 * 1000,
    })),
  });

  const events: UpcomingEvent[] = [];
  let isLoading = false;

  capped.forEach((flockId, i) => {
    const q = queries[i];
    if (q.isLoading) isLoading = true;
    if (!q.data) return;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (const schedule of q.data) {
      const scheduled = new Date(schedule.scheduledDate);
      const daysUntil = Math.floor(
        (scheduled.getTime() - today.getTime()) / 86_400_000,
      );
      events.push({
        flockId,
        scheduleId: schedule.id,
        vaccineName: schedule.vaccineName,
        targetDisease: schedule.targetDisease,
        scheduledDate: schedule.scheduledDate,
        daysUntil,
      });
    }
  });

  events.sort((a, b) => a.daysUntil - b.daysUntil);

  return { events, isLoading, isTruncated };
}
