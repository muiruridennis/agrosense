// lib/hooks/useBriefing.ts
"use client";

import { useMemo } from "react";
import { useQueries, useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { flockKeys, insightKeys } from "@/lib/query-keys";
import { useFarmFlocks } from "@/lib/hooks/usePoultry";
import { useFarms } from "@/lib/hooks/useFarms";
import type {
  ApiEnvelope,
  FlockInsightsResponse,
  InsightDto,
  ScopedInsight,
} from "@/types/insight";
import { compareInsights } from "@/app/dashboard/farms/[farmId]/insights/components/insight-ui";

/**
 * Flock fan-out cap when the dedicated briefing endpoint is not
 * available. Kept deliberately low: 10 flocks × 3 farms = 30 requests,
 * which is already borderline on a rural connection. If the briefing
 * endpoint exists, this is irrelevant.
 */
const FALLBACK_MAX_FLOCKS_PER_FARM = 10;

export type BriefingSource = "endpoint" | "fanout";

export interface FlockCoverage {
  insufficientHistory: boolean;
  evaluatedCategories: string[];
}

export interface BriefingResult {
  /** Findings, ranked and ready to render. */
  findings: ScopedInsight[];

  /**
   * Findings grouped by farm, unfiltered by status. Used to drive the
   * farm filter chips (open counts per farm).
   */
  byFarmId: Record<
    string,
    {
      open: number;
      critical: number;
      high: number;
      top: ScopedInsight | null;
    }
  >;

  /** Per-flock coverage, keyed by flockId. Empty when briefing source is "endpoint". */
  coverage: Record<string, FlockCoverage>;

  /**
   * Flocks whose records are older than FRESHNESS.currentDays.
   * Empty when briefing source is "endpoint" (endpoint returns
   * freshness per farm in its own envelope).
   */
  staleFlocks: Array<{ flockId: string; dataThrough: string | null }>;

  /** True when the briefing endpoint is not implemented. */
  isFallback: boolean;

  /** True when we know coverage is incomplete (fan-out cap, failures). */
  isPartial: boolean;

  /** Number of farms evaluated. */
  farmCount: number;

  /** Number of flocks evaluated. */
  flockCount: number;

  /** Human-readable last evaluation timestamp (max evaluatedAt). */
  lastEvaluatedAt: string | null;

  isLoading: boolean;
  isError: boolean;
  refetch: () => void;
  source: BriefingSource;
}

/**
 * Envelope shape of the (future) GET /insights/briefing response.
 * Defined here so the contract is explicit and the hook can be
 * switched over without touching callers.
 */
interface BriefingEnvelope {
  findings: InsightDto[];
  farms: Array<{ id: string; name: string | null }>;
  farmCount: number;
  flockCount: number;
  evaluatedAt: string;
}

/**
 * Fetch the cross-farm briefing.
 *
 * Prefers GET /insights/briefing. If that endpoint returns 404 or 501
 * — meaning it hasn't been deployed yet — falls back to the existing
 * per-flock fan-out. The two sources are NOT equivalent: the fallback
 * is capped, may be partial, and cannot distinguish stale data on a
 * per-farm basis. Callers see `isFallback` and `isPartial` and must
 * surface them honestly.
 */
export function useBriefing(): BriefingResult {
  const endpointQuery = useQuery({
    queryKey: ["insights", "briefing"],
    queryFn: async (): Promise<BriefingEnvelope> => {
      const res = await apiClient.get<ApiEnvelope<BriefingEnvelope>["data"]>(
        "/insights/briefing",
      );
      return res.data;
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    retry: (count, error) => {
      // Do not retry 404/501 — the endpoint simply isn't there yet.
      const status =
        error instanceof Error && "status" in error
          ? (error as { status?: number }).status
          : undefined;
      if (status === 404 || status === 501) return false;
      return count < 2;
    },
  });

  const endpointMissing =
    endpointQuery.isError && isMissingEndpointError(endpointQuery.error);

  // Fallback path only runs when we know the endpoint isn't there.
  const fallback = useFallbackBriefing(endpointMissing);

  const result = useMemo<BriefingResult>(() => {
    if (endpointQuery.data) {
      const findings = endpointQuery.data.findings.map((dto) => ({
        ...dto,
        farmName: dto.farm.name ?? null,
      })) as ScopedInsight[];

      const sorted = [...findings].sort(compareInsights);
      const byFarmId = groupByFarm(sorted);

      return {
        findings: sorted,
        byFarmId,
        coverage: {},
        staleFlocks: [],
        isFallback: false,
        isPartial: false,
        farmCount: endpointQuery.data.farmCount,
        flockCount: endpointQuery.data.flockCount,
        lastEvaluatedAt: endpointQuery.data.evaluatedAt,
        isLoading: false,
        isError: false,
        refetch: () => {
          void endpointQuery.refetch();
        },
        source: "endpoint",
      };
    }

    return {
      findings: fallback.findings,
      byFarmId: fallback.byFarmId,
      coverage: fallback.coverage,
      staleFlocks: fallback.staleFlocks,
      isFallback: true,
      isPartial: fallback.isPartial,
      farmCount: fallback.farmCount,
      flockCount: fallback.flockCount,
      lastEvaluatedAt: fallback.lastEvaluatedAt,
      isLoading: endpointQuery.isLoading || fallback.isLoading,
      isError:
        endpointMissing && fallback.isError && !fallback.findings.length,
      refetch: () => {
        void endpointQuery.refetch();
        fallback.refetch();
      },
      source: "fanout",
    };
  }, [endpointQuery, fallback, endpointMissing]);

  return result;
}

/* ═══════════════════════════════════════════════════════════════
   FALLBACK — client-side fan-out
   Only runs when GET /insights/briefing returns 404/501.
   ═══════════════════════════════════════════════════════════════ */

function useFallbackBriefing(enabled: boolean): {
  findings: ScopedInsight[];
  byFarmId: BriefingResult["byFarmId"];
  coverage: Record<string, FlockCoverage>;
  staleFlocks: BriefingResult["staleFlocks"];
  isPartial: boolean;
  farmCount: number;
  flockCount: number;
  lastEvaluatedAt: string | null;
  isLoading: boolean;
  isError: boolean;
  refetch: () => void;
} {
  const { data: farms, isLoading: farmsLoading } = useFarms();
  const farmIds = farms?.map((f) => f.id) ?? [];

  // Fetch flocks per farm, in parallel.
  const flockQueries = useQueries({
    queries: enabled
      ? farmIds.map((farmId) => ({
          queryKey: flockKeys.list(farmId),
          queryFn: async () => {
            const { apiClient } = await import("@/lib/api/client");
            const res = await apiClient.get<
              ApiEnvelope<Array<{ id: string; name: string | null; status: string }>>["data"]
            >(`/farms/${farmId}/flocks`);
            return res.data;
          },
          staleTime: 5 * 60 * 1000,
        }))
      : [],
  });

  const flocksByFarm = useMemo(() => {
    const map: Record<string, Array<{ id: string; name: string | null }>> = {};
    farmIds.forEach((farmId, i) => {
      const q = flockQueries[i];
      const flocks = q?.data ?? [];
      map[farmId] = flocks
        .filter((f) => f.status !== "CLOSED")
        .slice(0, FALLBACK_MAX_FLOCKS_PER_FARM);
    });
    return map;
  }, [farmIds, flockQueries]);

  const allFlocks = useMemo(
    () =>
      farmIds.flatMap((farmId) =>
        (flocksByFarm[farmId] ?? []).map((f) => ({ farmId, flockId: f.id })),
      ),
    [farmIds, flocksByFarm],
  );

  const insightQueries = useQueries({
    queries: enabled
      ? allFlocks.map(({ farmId, flockId }) => ({
          queryKey: insightKeys.flock(farmId, flockId),
          queryFn: async () => {
            const { apiClient } = await import("@/lib/api/client");
            const res = await apiClient.get<
              ApiEnvelope<FlockInsightsResponse>["data"]
            >(`/farms/${farmId}/flocks/${flockId}/insights`);
            return res.data;
          },
          staleTime: 5 * 60 * 1000,
        }))
      : [],
  });

  return useMemo(() => {
    const findings: ScopedInsight[] = [];
    const coverage: Record<string, FlockCoverage> = {};
    const staleFlocks: Array<{ flockId: string; dataThrough: string | null }> = [];
    let isLoading = enabled && (farmsLoading || flockQueries.some((q) => q.isLoading));
    let isError = false;
    let lastEvaluatedAt: string | null = null;

    const farmNameById = new Map(
      (farms ?? []).map((f) => [f.id, f.name] as const),
    );

    allFlocks.forEach(({ farmId, flockId }, i) => {
      const q = insightQueries[i];
      if (!q) return;
      if (q.isLoading) isLoading = true;
      if (q.isError) isError = true;
      if (!q.data) return;

      coverage[flockId] = {
        insufficientHistory: q.data.coverage.insufficientHistory,
        evaluatedCategories: q.data.coverage.evaluatedCategories,
      };

      if (q.data.evaluatedAt) {
        if (
          !lastEvaluatedAt ||
          q.data.evaluatedAt > lastEvaluatedAt
        ) {
          lastEvaluatedAt = q.data.evaluatedAt;
        }
      }

      for (const insight of q.data.insights) {
        const scoped: ScopedInsight = {
          ...insight,
          farmName: farmNameById.get(farmId) ?? insight.farm.name ?? null,
        };
        findings.push(scoped);

        if (
          insight.dataThrough &&
          isStale(insight.dataThrough)
        ) {
          staleFlocks.push({
            flockId,
            dataThrough: insight.dataThrough,
          });
        }
      }
    });

    const sorted = [...findings].sort(compareInsights);
    const byFarmId = groupByFarm(sorted);

    return {
      findings: sorted,
      byFarmId,
      coverage,
      staleFlocks: dedupeByFlockId(staleFlocks),
      isPartial:
        allFlocks.length >
          Object.values(flocksByFarm).reduce((n, f) => n + f.length, 0) ||
        insightQueries.some((q) => q.isError),
      farmCount: farmIds.length,
      flockCount: allFlocks.length,
      lastEvaluatedAt,
      isLoading,
      isError,
      refetch: () => {
        flockQueries.forEach((q) => void q.refetch());
        insightQueries.forEach((q) => void q.refetch());
      },
    };
  }, [
    enabled,
    farms,
    farmsLoading,
    farmIds,
    allFlocks,
    flocksByFarm,
    insightQueries,
    flockQueries,
  ]);
}

function isMissingEndpointError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const status = (error as { status?: number }).status;
  return status === 404 || status === 501;
}

function groupByFarm(findings: ScopedInsight[]): BriefingResult["byFarmId"] {
  const out: BriefingResult["byFarmId"] = {};
  for (const f of findings) {
    const farmId = f.farm.id;
    if (!out[farmId]) {
      out[farmId] = { open: 0, critical: 0, high: 0, top: null };
    }
    const bucket = out[farmId];
    if (f.status === "active") {
      bucket.open += 1;
      if (f.severity === "critical") bucket.critical += 1;
      if (f.severity === "high") bucket.high += 1;
      if (!bucket.top) bucket.top = f;
    }
  }
  return out;
}

function isStale(dataThrough: string): boolean {
  const d = new Date(`${dataThrough}T00:00:00Z`);
  const now = new Date();
  const todayUtc = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate(),
  );
  const days = Math.round((todayUtc - d.getTime()) / 86_400_000);
  return days >= 2;
}

function dedupeByFlockId(
  rows: Array<{ flockId: string; dataThrough: string | null }>,
): Array<{ flockId: string; dataThrough: string | null }> {
  const seen = new Set<string>();
  const out: typeof rows = [];
  for (const r of rows) {
    if (seen.has(r.flockId)) continue;
    seen.add(r.flockId);
    out.push(r);
  }
  return out;
}