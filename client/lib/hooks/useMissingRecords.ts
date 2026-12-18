"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { farmKeys } from "@/lib/query-keys";
import type { MissingRecordsPayload } from "@/types/flock-records";

// Takes farmId explicitly
export function useMissingRecords(farmId: string, date: string) {
  return useQuery<MissingRecordsPayload>({
    queryKey: farmKeys.missingRecords(farmId, date),
    queryFn: async () => {
      const response = await apiClient.get<MissingRecordsPayload>(
        `/farms/${farmId}/flock-records/missing?date=${encodeURIComponent(date)}`
      );
      return response.data;
    },
    enabled: Boolean(farmId) && Boolean(date),
    staleTime: 60 * 1000,
  });
}