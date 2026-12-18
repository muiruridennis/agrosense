// lib/hooks/scoped/useFarmInsights.ts
"use client";

import { useQueries } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { flockKeys, insightKeys } from "@/lib/query-keys";
import { useFarmFlocks } from "@/lib/hooks/usePoultry";
import { useFarms } from "@/lib/hooks/useFarms";
import type {
  ApiEnvelope,
  FlockInsightsResponse,
  InsightSeverityValue,
  ScopedInsight,
} from "@/types/insight";

const MAX_FLOCKS = 10;

const SEVERITY_RANK: Record<InsightSeverityValue, number> = {
  info: 0,
  low: 1,
  medium: 2,
  high: 3,
  critical: 4,
};

export interface FarmInsightsResult {
  insights: ScopedInsight[];
  /** Per-flock coverage, keyed by flockId. Missing key = not evaluated. */
  coverage: Record<
    string,
    {
      insufficientHistory: boolean;
      evaluatedCategories: string[];
    }
  >;
  /** Flocks that were actually queried (before the cap). */
  evaluatedFlockIds: string[];
  isLoading: boolean;
  isError: boolean;
  /** True when the farm has more flocks than we fan out over. */
  isTruncated: boolean;
  totalFlocks: number;
}

/**
 * Fan out GET /farms/:farmId/flocks/:flockId/insights across the farm's
 * operational flocks, cap 10, then merge client-side.
 *
 * Mirrors the useRecentActivity / useFlockTodayStatuses pattern. The
 * backend exposes insights per-flock only; a farm-wide aggregate is a
 * separate (backend) concern.
 */
export function useFarmInsights(
  farmId: string | null,
): FarmInsightsResult {
  const { data: farms } = useFarms();
  const farmName =
    farmId != null
      ? (farms?.find((f) => f.id === farmId)?.name ?? null)
      : null;

  const { data: flocks, isLoading: flocksLoading } = useFarmFlocks(
    farmId ?? "",
  );

  const operational =
    flocks?.filter((f) => f.status !== "CLOSED") ?? [];
  const capped = operational.slice(0, MAX_FLOCKS);
  const isTruncated = operational.length > MAX_FLOCKS;

  const queries = useQueries({
    queries: capped.map((flock) => ({
      queryKey: insightKeys.flock(farmId ?? "", flock.id),
      queryFn: async (): Promise<FlockInsightsResponse> => {
        const envelope = await apiClient.get<
          ApiEnvelope<FlockInsightsResponse>["data"]
        >(`/farms/${farmId}/flocks/${flock.id}/insights`);
        return envelope.data;
      },
      enabled: !!farmId && !!flock.id,
      staleTime: 2 * 60 * 1000,
    })),
  });

  const insights: ScopedInsight[] = [];
  const coverage: FarmInsightsResult["coverage"] = {};
  let isLoading = flocksLoading;
  let isError = false;

  capped.forEach((flock, i) => {
    const q = queries[i];
    if (q.isLoading) isLoading = true;
    if (q.isError) isError = true;
    if (!q.data) return;

    coverage[flock.id] = {
      insufficientHistory: q.data.coverage.insufficientHistory,
      evaluatedCategories: q.data.coverage.evaluatedCategories,
    };

    for (const insight of q.data.insights) {
      insights.push({
        ...insight,
        farmName: farmName ?? insight.farm.name ?? null,
      });
    }
  });

  insights.sort((a, b) => {
    const sev = SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity];
    if (sev !== 0) return sev;

    const at = a.dataThrough ?? "";
    const bt = b.dataThrough ?? "";
    if (at !== bt) return bt.localeCompare(at);

    return a.title.localeCompare(b.title);
  });

  return {
    insights,
    coverage,
    evaluatedFlockIds: capped.map((f) => f.id),
    isLoading,
    isError,
    isTruncated,
    totalFlocks: operational.length,
  };
}