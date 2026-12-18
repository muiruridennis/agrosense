"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { useScope } from "@/lib/hooks/useScope";
import { healthKeys } from "@/lib/query-keys";
import type {
  TreatmentListPayload,
  TreatmentStatus,
} from "@/types/health";

export interface TreatmentFilters {
  status?: TreatmentStatus;
  flockId?: string;
  incidentId?: string;
  page?: number;
  limit?: number;
}

function buildQuery(filters: TreatmentFilters): string {
  const p = new URLSearchParams();
  if (filters.status) p.set("status", filters.status);
  if (filters.flockId) p.set("flockId", filters.flockId);
  if (filters.incidentId) p.set("incidentId", filters.incidentId);
  p.set("page", String(filters.page ?? 1));
  p.set("limit", String(filters.limit ?? 25));
  return p.toString();
}

export function useHealthTreatments(filters: TreatmentFilters) {
  const { farmId } = useScope();

  return useQuery<TreatmentListPayload>({
    queryKey: healthKeys.treatments(
      farmId ?? "",
      filters as Record<string, unknown>,
    ),
    queryFn: async () => {
      const response = await apiClient.get<TreatmentListPayload>(
        `/farms/${farmId}/health/treatments?${buildQuery(filters)}`,
      );
      return response.data;
    },
    enabled: Boolean(farmId),
    staleTime: 30 * 1000,
    placeholderData: keepPreviousData,
  });
}