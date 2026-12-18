"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { useScope } from "@/lib/hooks/useScope";
import { healthKeys } from "@/lib/query-keys";
import type { HealthIncidentDetail } from "@/types/health";

export function useHealthIncident(incidentId: string) {
  const { farmId } = useScope();

  return useQuery<HealthIncidentDetail>({
    queryKey: healthKeys.incident(farmId ?? "", incidentId),
    queryFn: async () => {
      const response = await apiClient.get<HealthIncidentDetail>(
        `/farms/${farmId}/health/incidents/${incidentId}`,
      );
      return response.data;
    },
    enabled: Boolean(farmId) && Boolean(incidentId),
    staleTime: 30 * 1000,
  });
}