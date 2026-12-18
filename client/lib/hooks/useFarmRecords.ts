"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { farmKeys } from "@/lib/query-keys";
import type { FarmFlockRecordsPayload, FarmRecordsFilters } from "@/types/flock-records";

function buildQuery(filters: FarmRecordsFilters): string {
  const p = new URLSearchParams();
  if (filters.status && filters.status !== "all") p.set("status", filters.status);
  if (filters.flockId) p.set("flockId", filters.flockId);
  if (filters.houseId) p.set("houseId", filters.houseId);
  if (filters.from) p.set("from", filters.from);
  if (filters.to) p.set("to", filters.to);
  p.set("page", String(filters.page ?? 1));
  p.set("limit", String(filters.limit ?? 10));
  p.set("order", filters.order ?? "desc");
  return p.toString();
}

// Takes farmId explicitly
export function useFarmRecords(farmId: string, filters: FarmRecordsFilters) {
  return useQuery<FarmFlockRecordsPayload>({
    queryKey: farmKeys.flockRecords(farmId, filters),
    queryFn: async () => {
      const response = await apiClient.get<FarmFlockRecordsPayload>(
        `/farms/${farmId}/flock-records?${buildQuery(filters)}`
      );
      return response.data;
    },
    enabled: Boolean(farmId),
    staleTime: 60 * 1000,
    placeholderData: keepPreviousData,
  });
}