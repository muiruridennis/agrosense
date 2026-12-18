"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { useScope } from "@/lib/hooks/useScope";
import { healthKeys } from "@/lib/query-keys";

export function useHealthOverview(date: string) {
  const { farmId } = useScope();

  return useQuery({
    queryKey: healthKeys.overview(farmId ?? "", date),
    queryFn: async () => {
      const response = await apiClient.get<any>(
        `/farms/${farmId}/health/overview?date=${encodeURIComponent(date)}`,
      );
      return response.data;
    },
    enabled: Boolean(farmId) && Boolean(date),
    staleTime: 30 * 1000,
    refetchOnWindowFocus: true,
  });
}