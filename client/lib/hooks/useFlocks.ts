// lib/hooks/useFlocks.ts

"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { farmKeys, portfolioKeys } from "@/lib/query-keys";
import { useScopeStore } from "@/stores/scope-store";

export interface Flock {
  id: string;
  farmId?: string;
  houseId?: string;
  breed: string;
  type: string;
  status: string;
  currentCount: number;
  initialCount: number;
}

export function useFlocks() {
  const scope = useScopeStore((state) => state.scope);

  return useQuery<Flock[]>({
    queryKey:
      scope.type === "all"
        ? portfolioKeys.flocks()
        : farmKeys.flocks(scope.farmId),

    queryFn: async () => {
      if (scope.type === "all") {
        const response =
          await apiClient.get<Flock[]>(
            "/portfolio/flocks",
          );

        return response.data;
      }

      const response =
        await apiClient.get<Flock[]>(
          `/farms/${scope.farmId}/flocks`,
        );

      return response.data;
    },

    enabled:
      scope.type === "all" ||
      Boolean(scope.farmId),

    staleTime: 5 * 60 * 1000,
  });
}