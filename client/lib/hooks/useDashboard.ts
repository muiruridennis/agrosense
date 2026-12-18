// lib/hooks/useDashboard.ts
//
// Data hooks for the unified dashboard.
//
//   GET /dashboard/summary[?farmId=]   → PortfolioResponse
//   GET /dashboard/farms/:farmId/flocks → FlockBreakdownResponse  (farm scope only)
//
// Changes from the previous version:
//   - keepPreviousData: switching farm keeps the old screen (dimmed by the
//     isFetching state) instead of flashing a full skeleton.
//   - Query params go through axios `params`, not string interpolation.
//   - The populated dev fixture is loaded with a dynamic import, only outside
//     production, so it never ships in the production bundle. The existing
//     fixtures module is untouched.
//
// Dev fixtures: `?fixture=<key>`. `populated` is the new, fully-populated
// dataset; any other key resolves through lib/fixtures/portfolio as before.

"use client";

import {
  keepPreviousData,
  useQuery,
  type UseQueryResult,
} from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";

import { apiClient, type ApiSuccess } from "@/lib/api/client";
import type {
  FlockBreakdownResponse,
  PortfolioResponse,
} from "@/types/portfolio";
import {
  getPortfolioFixture,
  portfolioFixtures,
} from "@/lib/fixtures/portfolio";

export const dashboardKeys = {
  all: ["dashboard"] as const,
  summary: (farmId: string | null, fixture: string | null) =>
    [...dashboardKeys.all, "summary", farmId ?? "portfolio", fixture ?? "live"] as const,
  flocks: (farmId: string, fixture: string | null) =>
    [...dashboardKeys.all, "flocks", farmId, fixture ?? "live"] as const,
};

const FIXTURES_ENABLED = process.env.NODE_ENV !== "production";
const POPULATED = "populated";
const REAL = "real";

function useFixtureKey(override?: string): string | null {
  const searchParams = useSearchParams();
  if (!FIXTURES_ENABLED) return null;
  return override ?? searchParams.get("fixture");
}

function legacyFixture(key: string | null): PortfolioResponse | null {
  if (!key || !(key in portfolioFixtures)) return null;
  return getPortfolioFixture(key) ?? null;
}

export function useDashboard(
  farmId: string | null,
  options?: { fixtureKey?: string },
): UseQueryResult<PortfolioResponse, Error> {
  const fixtureKey = useFixtureKey(options?.fixtureKey);

  return useQuery<PortfolioResponse, Error>({
    queryKey: dashboardKeys.summary(farmId, fixtureKey),
    queryFn: async () => {
      if (fixtureKey === POPULATED) {
        const fixtures = await import("@/lib/fixtures/portfolio-populated");
        return fixtures.populatedPortfolio(farmId);
      }

      if (fixtureKey === REAL) {
        const fixtures = await import("@/lib/fixtures/summary-real");
        return fixtures.realSummary(farmId);
      }

      const legacy = legacyFixture(fixtureKey);
      if (legacy) return legacy;

      const envelope = await apiClient.get<ApiSuccess<PortfolioResponse>>(
        "/dashboard/summary",
        farmId ? { farmId } : undefined,
      );
      return envelope.data;
    },
    placeholderData: keepPreviousData,
    staleTime: fixtureKey ? Infinity : 60_000,
    refetchOnWindowFocus: !fixtureKey,
  });
}

/** Only enabled when a farm is selected. */
export function useFlockBreakdown(
  farmId: string | null,
): UseQueryResult<FlockBreakdownResponse, Error> {
  const fixtureKey = useFixtureKey();

  return useQuery<FlockBreakdownResponse, Error>({
    queryKey: farmId
      ? dashboardKeys.flocks(farmId, fixtureKey)
      : [...dashboardKeys.all, "flocks", "disabled"],
    queryFn: async () => {
      if (!farmId) throw new Error("useFlockBreakdown called without a farmId");

      if (fixtureKey === POPULATED) {
        const fixtures = await import("@/lib/fixtures/portfolio-populated");
        return fixtures.populatedFlocks(farmId);
      }

      if (fixtureKey === REAL) {
        const fixtures = await import("@/lib/fixtures/summary-real");
        return fixtures.realFlocks(farmId);
      }

      // Path-scoped, as tested in Postman: /dashboard/farms/:farmId/flocks.
      const envelope = await apiClient.get<ApiSuccess<FlockBreakdownResponse>>(
        `/dashboard/farms/${encodeURIComponent(farmId)}/flocks`,
      );
      return envelope.data;
    },
    enabled: !!farmId,
    placeholderData: keepPreviousData,
    staleTime: fixtureKey ? Infinity : 60_000,
    refetchOnWindowFocus: !fixtureKey,
  });
}