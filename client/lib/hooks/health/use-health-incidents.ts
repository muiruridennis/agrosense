"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { useScope } from "@/lib/hooks/useScope";
import { healthKeys } from "@/lib/query-keys";
import type {
  IncidentListPayload,
  IncidentSeverity,
  IncidentStatus,
} from "@/types/health";

export interface IncidentFilters {
  status?: IncidentStatus;
  severity?: IncidentSeverity;
  flockId?: string;
  openOnly?: boolean;
  page?: number;
  limit?: number;
}

function buildQuery(filters: IncidentFilters): string {
  const p = new URLSearchParams();
  if (filters.status) p.set("status", filters.status);
  if (filters.severity) p.set("severity", filters.severity);
  if (filters.flockId) p.set("flockId", filters.flockId);
  if (filters.openOnly) p.set("openOnly", "true");
  p.set("page", String(filters.page ?? 1));
  p.set("limit", String(filters.limit ?? 25));
  return p.toString();
}

export function useHealthIncidents(filters: IncidentFilters) {
  const { farmId } = useScope();

  return useQuery<IncidentListPayload>({
    queryKey: healthKeys.incidents(farmId ?? "", filters as Record<string, unknown>),
    queryFn: async () => {
      const response = await apiClient.get<IncidentListPayload>(
        `/farms/${farmId}/health/incidents?${buildQuery(filters)}`,
      );
      return response.data;
    },
    enabled: Boolean(farmId),
    staleTime: 30 * 1000,
    placeholderData: keepPreviousData,
  });
}