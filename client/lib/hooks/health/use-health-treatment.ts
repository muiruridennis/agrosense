"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { useScope } from "@/lib/hooks/useScope";
import { healthKeys } from "@/lib/query-keys";
import type { TreatmentCourse } from "@/types/health";

export function useHealthTreatment(treatmentId: string) {
  const { farmId } = useScope();

  return useQuery<TreatmentCourse>({
    queryKey: [...healthKeys.treatments(farmId ?? ""), treatmentId],
    queryFn: async () => {
      const response = await apiClient.get<TreatmentCourse>(
        `/farms/${farmId}/health/treatments/${treatmentId}`,
      );
      return response.data;
    },
    enabled: Boolean(farmId) && Boolean(treatmentId),
    staleTime: 30 * 1000,
  });
}