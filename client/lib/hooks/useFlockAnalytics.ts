// lib/hooks/useFlockAnalytics.ts
"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { flockAnalyticsKeys } from "@/lib/query-keys";

export function useFlockSummary(
  farmId: string | undefined,
  flockId: string | undefined,
) {
  return useQuery({
    queryKey:
      farmId && flockId
        ? flockAnalyticsKeys.summary(farmId, flockId)
        : ["flock-analytics", "summary", "disabled"],

    queryFn: async () => {
      if (!farmId || !flockId) {
        throw new Error("farmId and flockId are required");
      }

      const response = await apiClient.get(
        `/farms/${farmId}/flocks/${flockId}/summary`,
      );

      return response.data;
    },

    enabled: Boolean(farmId && flockId),
  });
}

export function useFlockFeedEfficiency(
  farmId: string | undefined,
  flockId: string | undefined,
) {
  return useQuery({
    queryKey:
      farmId && flockId
        ? flockAnalyticsKeys.feedEfficiency(farmId, flockId)
        : ["flock-analytics", "feed-efficiency", "disabled"],

    queryFn: async () => {
      if (!farmId || !flockId) {
        throw new Error("farmId and flockId are required");
      }

      const response = await apiClient.get(
        `/farms/${farmId}/flocks/${flockId}/feed-efficiency`,
      );

      return response.data;
    },

    enabled: Boolean(farmId && flockId),
  });
}

export function useEggProductionTrend(
  farmId: string | undefined,
  flockId: string | undefined,
  days = 7,
) {
  return useQuery({
    queryKey:
      farmId && flockId
        ? flockAnalyticsKeys.eggProductionTrend(
            farmId,
            flockId,
            days,
          )
        : ["flock-analytics", "egg-production-trend", "disabled"],

    queryFn: async () => {
      if (!farmId || !flockId) {
        throw new Error("farmId and flockId are required");
      }

      const response = await apiClient.get(
        `/farms/${farmId}/flocks/${flockId}/egg-production-trend`,
        {
          params: { days },
        },
      );

      return response.data;
    },

    enabled: Boolean(farmId && flockId),
  });
}

export function useGrowthTrend(
  farmId: string | undefined,
  flockId: string | undefined,
  days = 14,
) {
  return useQuery({
    queryKey:
      farmId && flockId
        ? flockAnalyticsKeys.growthTrend(
            farmId,
            flockId,
            days,
          )
        : ["flock-analytics", "growth-trend", "disabled"],

    queryFn: async () => {
      if (!farmId || !flockId) {
        throw new Error("farmId and flockId are required");
      }

      const response = await apiClient.get(
        `/farms/${farmId}/flocks/${flockId}/growth-trend`,
        {
          params: { days },
        },
      );

      return response.data;
    },

    enabled: Boolean(farmId && flockId),
  });
}

export function useFlockForecast(
  farmId: string | undefined,
  flockId: string | undefined,
  targetWeightKg: number | undefined,
) {
  return useQuery({
    queryKey:
      farmId &&
      flockId &&
      targetWeightKg !== undefined
        ? flockAnalyticsKeys.forecast(
            farmId,
            flockId,
            targetWeightKg,
          )
        : ["flock-analytics", "forecast", "disabled"],

    queryFn: async () => {
      if (
        !farmId ||
        !flockId ||
        targetWeightKg === undefined
      ) {
        throw new Error(
          "farmId, flockId and targetWeightKg are required",
        );
      }

      const response = await apiClient.get(
        `/farms/${farmId}/flocks/${flockId}/forecast`,
        {
          params: {
            targetWeightKg,
          },
        },
      );

      return response.data;
    },

    enabled: Boolean(
      farmId &&
        flockId &&
        targetWeightKg !== undefined,
    ),
  });
}