"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient, ApiSuccess } from "@/lib/api/client";
import type { PortfolioAttentionItem } from "@/types/portfolio";

export function useFarmAttention(farmId: string | undefined) {
  return useQuery({
    queryKey: ["portfolio", "farm", farmId, "attention"],
    queryFn: async () => {
      const envelope = await apiClient.get<ApiSuccess<PortfolioAttentionItem[]>>(
        `/dashboard/farms/${farmId}/attention`,
      );
      return envelope.data;
    },
    enabled: !!farmId,
    staleTime: 60_000,
  });
}