"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { useScope } from "@/lib/hooks/useScope";
import { healthKeys } from "@/lib/query-keys";
import type { HealthAlert } from "@/types/health";

export function useHealthAlert(alertId: string) {
  const { farmId } = useScope();

  return useQuery<HealthAlert>({
    queryKey: healthKeys.alert(farmId ?? "", alertId),
    queryFn: async () => {
      const response = await apiClient.get<HealthAlert>(
        `/farms/${farmId}/health/alerts/${alertId}`,
      );
      return response.data;
    },
    enabled: Boolean(farmId) && Boolean(alertId),
    staleTime: 30 * 1000,
  });
}