// lib/hooks/useAlerts.ts

"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { farmKeys, portfolioKeys } from "@/lib/query-keys";
import { useScopeStore } from "@/stores/scope-store";

export interface FarmAlert {
  id: string;
  farmId?: string;
  type: string;
  severity: "low" | "medium" | "high" | "critical";
  title: string;
  message: string;
  createdAt: string;
  resolved: boolean;
}

export function useAlerts() {
  const scope = useScopeStore((state) => state.scope);

  return useQuery<FarmAlert[]>({
    queryKey:
      scope.type === "all"
        ? portfolioKeys.alerts()
        : farmKeys.alerts(scope.farmId),

    queryFn: async () => {
      if (scope.type === "all") {
        const response =
          await apiClient.get<FarmAlert[]>(
            "/portfolio/alerts",
          );

        return response.data;
      }

      const response =
        await apiClient.get<FarmAlert[]>(
          `/farms/${scope.farmId}/alerts`,
        );

      return response.data;
    },

    enabled:
      scope.type === "all" ||
      Boolean(scope.farmId),

    staleTime: 2 * 60 * 1000,
  });
}