"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { useScope } from "@/lib/hooks/useScope";

export interface FarmSettings {
  id: string;
  name: string;
  description: string | null;
  country: string;
  region: string;
  subRegion: string | null;
  timezone: string;
  areaHectares: number | null;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
}

export function useFarmSettings() {
  const { farmId } = useScope();

  return useQuery<FarmSettings>({
    queryKey: ["settings", "farm", farmId],
    queryFn: async () => {
      const response = await apiClient.get<FarmSettings>(
        `/farms/${farmId}/settings`,
      );
      return response.data;
    },
    enabled: Boolean(farmId),
    staleTime: 5 * 60 * 1000,
  });
}