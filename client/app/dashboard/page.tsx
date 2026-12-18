// app/dashboard/components/portfolio/PortfolioPage.tsx
//
// The composed dashboard. Orchestration only: fetch, derive, place.
//
// Layout (desktop ≥1280px): a hero band spanning the page, then two columns,
// analysis on the left and a fixed 360px rail on the right. DOM order is the
// MOBILE order, so on a phone what needs attention comes straight after the
// key figures, before any chart:
//
//   header + period → key figures → attention strip → attention → actions
//   → analysis → farms/flocks → money
//
// On xl screens the same elements are placed in two columns with explicit grid
// positions, so one DOM serves both layouts and nothing is rendered twice.
//
// Two requests drive the page, and they are kept deliberately separate:
//   summary    what needs me NOW (fixed windows, a snapshot)
//   analytics  how the SELECTED PERIOD went (follows the period selector)
//
// The shell (dashboard-shell.tsx) provides the max-width container, padding
// and the page <h1>, so this page adds none of its own.

"use client";

import { Suspense, useCallback, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { useAnalytics } from "@/lib/hooks/useAnalytics";
import { useDashboard, useFlockBreakdown } from "@/lib/hooks/useDashboard";
import { farmPath } from "@/lib/dashboard/actions";
import { buildDistribution } from "@/lib/dashboard/derive";
import { buildHero } from "@/lib/dashboard/hero";
import {
  parsePeriod,
  writePeriod,
  type PeriodSelection,
} from "@/lib/dashboard/period";
import { plural } from "@/lib/dashboard/format";
import type { PortfolioResponse } from "@/types/portfolio";

import { AttentionPanel } from "./components/portfolio/AttentionPanel";
import { DashboardHeader } from "./components/portfolio/DashboardHeader";
import { DataFreshnessBanner } from "./components/portfolio/DataFreshnessBanner";
import {
  DashboardEmpty,
  DashboardError,
  DashboardSkeleton,
  PartialFailureNotice,
  UnavailablePanel,
} from "./components/portfolio/DashboardStates";
import { DistributionCard } from "./components/portfolio/DistributionCard";
import { FarmsGrid } from "./components/portfolio/FarmsGrid";
import { FinancialExposure } from "./components/portfolio/FinancialExposure";
import { FlockTable } from "./components/portfolio/FlockTable";
import { HeroBand, QuietStats } from "./components/portfolio/HeroBand";
import { PeriodSelector } from "./components/portfolio/PeriodSelector";
import { QuickActions } from "./components/portfolio/QuickActions";
import { ProductionChart } from "./components/portfolio/ProductionChart";

type SummaryQuery = ReturnType<typeof useDashboard>;
type FlocksQuery = ReturnType<typeof useFlockBreakdown>;
type AnalyticsQuery = ReturnType<typeof useAnalytics>;

/** Small screens only: a one-line pointer to the attention list below. */
function AttentionStrip({ data }: { data: PortfolioResponse }) {
  const actions = data.needsAction.totalCount;
  const gaps = data.dataGaps.totalCount;
  if (actions === 0 && gaps === 0) return null;

  return (
    <a
      href="#attention"
      className="card flex items-center justify-between gap-3 px-4 py-3 text-sm xl:hidden"
    >
      <span className="text-foreground">
        <span className="font-medium">{actions} need action</span>
        <span className="text-foreground-muted"> · {plural(gaps, "data gap")}</span>
      </span>
      <span className="text-xs font-medium text-primary-text">View</span>
    </a>
  );
}

function AnalyticsPanelState({
  query,
}: {
  query: AnalyticsQuery;
}) {
  if (query.isLoading) {
    return <div className="card h-[420px] animate-pulse" aria-busy="true" aria-label="Loading production" />;
  }
  return (
    <div className="space-y-2">
      <UnavailablePanel name="Production analytics" />
      <button
        type="button"
        onClick={() => query.refetch()}
        className="text-xs font-medium text-primary-text hover:underline"
      >
        Retry
      </button>
    </div>
  );
}

function DashboardContent({
  data,
  summary,
  flocks,
  analytics,
  period,
  onPeriodChange,
  onRefresh,
}: {
  data: PortfolioResponse;
  summary: SummaryQuery;
  flocks: FlocksQuery;
  analytics: AnalyticsQuery;
  period: PeriodSelection;
  onPeriodChange: (next: PeriodSelection) => void;
  onRefresh: () => void;
}) {
  const isFarmScope = data.scope.kind === "farm";
  const scopeFarmId = data.scope.farmId;

  // The farm that links and actions point into. With several farms at
  // portfolio scope it is deliberately null: nothing guesses a farm.
  const linkFarmId =
    scopeFarmId ?? (data.farms.length === 1 ? data.farms[0].farmId : null);

  const hero = useMemo(
    () =>
      buildHero({
        summary: data,
        analytics: analytics.data,
        analyticsFailed: analytics.isError && !analytics.data,
      }),
    [data, analytics.data, analytics.isError],
  );

  const distribution = useMemo(
    () => buildDistribution(data, flocks.data?.flocks ?? null),
    [data, flocks.data],
  );

  const failed = new Set(data.unavailable);

  return (
    <div className="space-y-6">
      <DashboardHeader
        data={data}
        onRefresh={onRefresh}
        isFetching={summary.isFetching || analytics.isFetching}
      >
        <PeriodSelector
          value={period}
          onChange={onPeriodChange}
          resolved={analytics.data ?? null}
          isFetching={analytics.isFetching}
        />
      </DashboardHeader>

      <DataFreshnessBanner
        data={data}
        analytics={analytics.data}
        recordsHref={linkFarmId ? farmPath(linkFarmId, "/records") : null}
      />

      <div className="space-y-3">
        <HeroBand columns={hero.columns} linkFarmId={linkFarmId} />
        <QuietStats stats={hero.stats} />
      </div>

      <AttentionStrip data={data} />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22.5rem]">
        <div className="min-w-0 xl:col-start-2 xl:row-start-1">
          <AttentionPanel data={data} />
        </div>

        <div className="min-w-0 xl:col-start-2 xl:row-start-2">
          <QuickActions
            scopeFarmId={scopeFarmId}
            farms={data.farms}
            canSeeFinance={data.money !== null}
            dataGapCount={data.dataGaps.flocksAffected ?? data.dataGaps.totalCount}
          />
        </div>

        <div className="min-w-0 space-y-6 xl:col-start-1 xl:row-span-2 xl:row-start-1">
          {analytics.data ? (
            <ProductionChart
              analytics={analytics.data}
              recordsHref={linkFarmId ? farmPath(linkFarmId, "/records") : null}
              isFetching={analytics.isFetching}
            />
          ) : (
            <AnalyticsPanelState query={analytics} />
          )}

          {/* Two or fewer segments just repeat the farms list / flock table below. */}
          {(isFarmScope && flocks.isLoading) ||
          (distribution && distribution.segments.length >= 3) ? (
            <DistributionCard
              model={distribution}
              isLoading={isFarmScope && flocks.isLoading}
            />
          ) : null}

          {isFarmScope && scopeFarmId ? (
            <FlockTable
              farmId={scopeFarmId}
              data={flocks.data}
              isLoading={flocks.isLoading}
              isError={flocks.isError}
              onRetry={() => flocks.refetch()}
            />
          ) : (
            <FarmsGrid data={data} />
          )}

          {failed.has("finance") ? (
            <UnavailablePanel name="Finance" />
          ) : (
            <FinancialExposure
              money={data.money}
              financeHref={linkFarmId ? farmPath(linkFarmId, "/finance") : null}
            />
          )}
        </div>
      </div>

      {data.unavailable.length > 0 && (
        <PartialFailureNotice
          unavailable={data.unavailable}
          onRetry={onRefresh}
          isRetrying={summary.isFetching}
        />
      )}
    </div>
  );
}

function PortfolioPageInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const farmId = searchParams.get("farmId");
  const period = useMemo(() => parsePeriod(searchParams), [searchParams]);

  const summary = useDashboard(farmId);
  const flocks = useFlockBreakdown(farmId);
  const analytics = useAnalytics({ farmId, period });

  const push = useCallback(
    (params: URLSearchParams) => {
      const query = params.toString();
      router.push(query ? `${pathname}?${query}` : pathname);
    },
    [router, pathname],
  );

  const setPeriod = useCallback(
    (next: PeriodSelection) => push(writePeriod(new URLSearchParams(searchParams.toString()), next)),
    [searchParams, push],
  );

  const refresh = useCallback(() => {
    void summary.refetch();
    void analytics.refetch();
    if (farmId) void flocks.refetch();
  }, [summary, analytics, flocks, farmId]);

  if (summary.isLoading) return <DashboardSkeleton />;

  if (summary.isError || !summary.data) {
    return <DashboardError onRetry={refresh} isRetrying={summary.isFetching} />;
  }

  const data = summary.data;

  if (data.scope.kind === "portfolio" && data.farms.length === 0) {
    return <DashboardEmpty />;
  }

  return (
    <DashboardContent
      data={data}
      summary={summary}
      flocks={flocks}
      analytics={analytics}
      period={period}
      onPeriodChange={setPeriod}
      onRefresh={refresh}
    />
  );
}

export default  function PortfolioPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <PortfolioPageInner />
    </Suspense>
  );
}