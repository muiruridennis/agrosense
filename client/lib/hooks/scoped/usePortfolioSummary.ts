"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient, type ApiSuccess } from "@/lib/api/client";
import type { PortfolioResponse } from "@/types/portfolio";

export function usePortfolioSummary() {
  return useQuery({
    queryKey: ["portfolio", "summary"],
    queryFn: async () => {
      const envelope = await apiClient.get<ApiSuccess<PortfolioResponse>>(
        "/portfolio/summary",
      );
      return envelope.data;
    },
    staleTime: 60_000,
  });
}