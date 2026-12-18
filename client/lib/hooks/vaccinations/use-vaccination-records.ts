"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { useScope } from "@/lib/hooks/useScope";
import type { VaccinationRecord } from "./use-vaccination-schedules";

export function useVaccinationRecords(flockId: string) {
  const { farmId } = useScope();

  return useQuery<VaccinationRecord[]>({
    queryKey: ["vaccinations", farmId, flockId, "records"],
    queryFn: async () => {
      const response = await apiClient.get<VaccinationRecord[]>(
        `/farms/${farmId}/flocks/${flockId}/vaccinations/records`,
      );
      return response.data;
    },
    enabled: Boolean(farmId) && Boolean(flockId),
    staleTime: 30 * 1000,
  });
}