// lib/hooks/useHouses.ts

"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { farmKeys, portfolioKeys } from "@/lib/query-keys";
import { useScopeStore } from "@/stores/scope-store";

export interface PoultryHouse {
  id: string;
  farmId?: string;
  name: string;
  capacity: number;
  houseType?: string;
  isActive: boolean;
  notes?: string;
}

export function useHouses() {
  const scope = useScopeStore((state) => state.scope);

  return useQuery<PoultryHouse[]>({
    queryKey:
      scope.type === "all"
        ? portfolioKeys.houses()
        : farmKeys.houses(scope.farmId),

    queryFn: async () => {
      if (scope.type === "all") {
        const response =
          await apiClient.get<PoultryHouse[]>(
            "/portfolio/houses",
          );

        return response.data;
      }

      const response =
        await apiClient.get<PoultryHouse[]>(
          `/farms/${scope.farmId}/poultry/houses`,
        );

      return response.data;
    },

    enabled:
      scope.type === "all" ||
      Boolean(scope.farmId),

    staleTime: 5 * 60 * 1000,
  });
}