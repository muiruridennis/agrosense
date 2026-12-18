// lib/hooks/useAnalytics.ts
//
// GET /dashboard/analytics for the selected period, farm and flock.
//
// keepPreviousData: changing the period keeps the current chart on screen
// (the caller dims it while `isFetching`) instead of flashing a skeleton.
// Dev fixtures: /dashboard?fixture=real (or populated), loaded with a dynamic import outside
// production only.

"use client";

import {
  keepPreviousData,
  useQuery,
  type UseQueryResult,
} from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";

import { apiClient, type ApiSuccess } from "@/lib/api/client";
import { periodQuery, type PeriodSelection } from "@/lib/dashboard/period";
import type { DashboardAnalytics } from "@/types/portfolio-analytics";

const FIXTURES_ENABLED = process.env.NODE_ENV !== "production";

export const analyticsKeys = {
  all: ["dashboard", "analytics"] as const,
  list: (
    farmId: string | null,
    flockId: string | null,
    period: PeriodSelection,
    fixture: string | null,
  ) =>
    [
      ...analyticsKeys.all,
      farmId ?? "portfolio",
      flockId ?? "all-flocks",
      period.preset,
      period.from ?? "",
      period.to ?? "",
      fixture ?? "live",
    ] as const,
};

export function useAnalytics(input: {
  farmId: string | null;
  flockId?: string | null;
  period: PeriodSelection;
}): UseQueryResult<DashboardAnalytics, Error> {
  const searchParams = useSearchParams();
  const fixture = FIXTURES_ENABLED ? searchParams.get("fixture") : null;
  const flockId = input.flockId ?? null;

  return useQuery<DashboardAnalytics, Error>({
    queryKey: analyticsKeys.list(input.farmId, flockId, input.period, fixture),
    queryFn: async () => {
      if (fixture === "real" || fixture === "populated") {
        const fixtures = await import("@/lib/fixtures/analytics-real");
        return fixtures.realAnalytics(input.farmId);
      }

      const envelope = await apiClient.get<ApiSuccess<DashboardAnalytics>>(
        "/dashboard/analytics",
        {
          ...periodQuery(input.period),
          ...(input.farmId ? { farmId: input.farmId } : {}),
          ...(flockId ? { flockId } : {}),
        },
      );
      return envelope.data;
    },
    placeholderData: keepPreviousData,
    staleTime: fixture ? Infinity : 60_000,
    refetchOnWindowFocus: !fixture,
  });
}