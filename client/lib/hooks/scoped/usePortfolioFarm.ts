"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient, ApiSuccess } from "@/lib/api/client";
import type { FarmOverview } from "@/types/portfolio";

export function usePortfolioFarm(farmId: string | undefined) {
  return useQuery({
    queryKey: ["portfolio", "farm", farmId],
    queryFn: async () => {
      const envelope = await apiClient.get<ApiSuccess<FarmOverview>>(
        `/dashboard/farms/${farmId}`,
      );
      return envelope.data;
    },
    enabled: !!farmId,
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });
}