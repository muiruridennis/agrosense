"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { useScope } from "@/lib/hooks/useScope";
import { healthKeys } from "@/lib/query-keys";
import type { AlertListPayload, AlertSeverity, AlertStatus } from "@/types/health";

export interface AlertFilters {
  status?: AlertStatus | "open";
  severity?: AlertSeverity;
  flockId?: string;
  includeShadow?: boolean;
  page?: number;
  limit?: number;
}

function buildQuery(filters: AlertFilters): string {
  const p = new URLSearchParams();
  // Backend default is "open" (active + acknowledged). Only send status
  // when the caller overrides it to a specific value or "all".
  if (filters.status && filters.status !== "open") {
    p.set("status", filters.status);
  }
  if (filters.severity) p.set("severity", filters.severity);
  if (filters.flockId) p.set("flockId", filters.flockId);
  if (filters.includeShadow) p.set("includeShadow", "true");
  p.set("page", String(filters.page ?? 1));
  p.set("limit", String(filters.limit ?? 25));
  return p.toString();
}

export function useHealthAlerts(filters: AlertFilters) {
  const { farmId } = useScope();

  return useQuery<AlertListPayload>({
    queryKey: healthKeys.alerts(farmId ?? "", filters as Record<string, unknown>),
    queryFn: async () => {
      const response = await apiClient.get<AlertListPayload>(
        `/farms/${farmId}/health/alerts?${buildQuery(filters)}`,
      );
      return response.data;
    },
    enabled: Boolean(farmId),
    staleTime: 30 * 1000,
    placeholderData: keepPreviousData,
  });
}