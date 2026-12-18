// lib/hooks/usePoultrySummary.ts
"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { useScopeStore } from "@/stores/scope-store";
import { farmKeys, portfolioKeys } from "@/lib/query-keys";

export interface PoultrySummary {
  farms?: {
    total: number;
    active: number;
  };

  houses: {
    total: number;
    active?: number;
  };

  flocks: {
    total: number;
    active?: number;
  };

  birds: {
    total: number;
    active?: number;
  };
}

export function usePoultrySummary() {
  const scope = useScopeStore((state) => state.scope);

  return useQuery<PoultrySummary>({
    queryKey:
      scope.type === "all"
        ? portfolioKeys.poultry.summary()
        : farmKeys.poultrySummary(scope.farmId),

    queryFn: async () => {
      if (scope.type === "all") {
        const response = await apiClient.get<PoultrySummary>(
          "/portfolio/poultry/summary",
        );

        return response.data;
      }

      const response = await apiClient.get<PoultrySummary>(
        `/farms/${scope.farmId}/poultry/summary`,
      );

      return response.data;
    },

    staleTime: 5 * 60 * 1000,
  });
}