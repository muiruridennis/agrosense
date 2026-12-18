// lib/hooks/scoped/useFlockTodayStatuses.ts
"use client";

import { useQueries } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { flockKeys } from "@/lib/query-keys";
import { FlockRecord } from "@/types";

const MAX_FLOCKS = 10;

export interface TodayStatus {
  flockId: string;
  exists: boolean;
  record: FlockRecord | null;
  status: string | null;
  isLoading: boolean;
  isError: boolean;
}

/**
 * Batch-fetch today's record status for multiple flocks.
 *
 * Fanned out as N parallel queries because the backend doesn't yet
 * expose an aggregate endpoint. Capped at MAX_FLOCKS to avoid
 * runaway request counts. Beyond the cap, only the first N flocks
 * are queried; callers should show a "showing first N" note.
 */
export function useFlockTodayStatuses(
  farmId: string,
  flockIds: string[],
): {
  byFlockId: Record<string, TodayStatus>;
  isLoading: boolean;
  isTruncated: boolean;
} {
  const capped = flockIds.slice(0, MAX_FLOCKS);
  const isTruncated = flockIds.length > MAX_FLOCKS;

  const queries = useQueries({
    queries: capped.map((flockId) => ({
      queryKey: flockKeys.todayRecord(flockId),
      queryFn: async () => {
        const envelope = await apiClient.get<{
          exists: boolean;
          record: FlockRecord | null;
          status: string | null;
        }>(`/farms/${farmId}/flocks/${flockId}/records`);
        return envelope.data;
      },
      enabled: !!farmId && !!flockId,
      staleTime: 60 * 1000,
    })),
  });

  const byFlockId: Record<string, TodayStatus> = {};
  let isLoading = false;

  capped.forEach((flockId, i) => {
    const q = queries[i];
    if (q.isLoading) isLoading = true;
    byFlockId[flockId] = {
      flockId,
      exists: q.data?.exists ?? false,
      record: q.data?.record ?? null,
      status: q.data?.status ?? null,
      isLoading: q.isLoading,
      isError: q.isError,
    };
  });

  return { byFlockId, isLoading, isTruncated };
}
