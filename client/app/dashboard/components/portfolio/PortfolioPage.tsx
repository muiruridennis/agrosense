// app/dashboard/components/portfolio/PortfolioPage.tsx
//
// The composed dashboard page. This is what /dashboard renders.
//
// Orchestration only. Every section component already exists. This file:
//   1. Reads the current scope from the URL (farmId or null)
//   2. Fetches the summary via useDashboard
//   3. Wires the scope selector into the header
//   4. Renders sections in priority order
//   5. Handles loading, error, empty, and partial-failure states
//   6. Swaps FarmsGrid for FlockBreakdown at farm scope (breakdown stubbed)
//
// The page is wrapped in Suspense because useSearchParams() requires it.
//
// Section order (deliberate):
//   1. Header + scope selector
//   2. KPI strip — scale and verdict
//   3. Needs action hero — what needs intervention
//   4. Data gaps — what can't be trusted
//   5. Farms grid (portfolio) / flock breakdown (farm)
//   6. Production panel — trends
//   7. Financial exposure — money
//   8. Partial-failure notice (when applicable)
//
// Sections 3 and 4 come before 5 because on a phone, the "what needs
// attention" answer must be visible without scrolling past a farm grid.

"use client";

import { Suspense, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { AlertCircle, RefreshCw, Warehouse } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

import { useDashboard } from "@/lib/hooks/useDashboard";
import { useFlockBreakdown } from "@/lib/hooks/useDashboard";
import type {
  PortfolioResponse,
  PortfolioUnavailableSection,
} from "@/types/portfolio";

import { ScopeSelector } from "./ScopeSelector";
import { KpiStrip } from "./KpiStrip";
import { NeedsActionHero } from "./NeedsActionHero";
import { DataGapsPanel } from "./DataGapsPanel";
import { FarmsGrid } from "./FarmsGrid";
import { ProductionPanel } from "./ProductionPanel";
import { FinancialExposure } from "./FinancialExposure";

// ─────────────────────────────────────────────────────────────────────────
// Loading state
// ─────────────────────────────────────────────────────────────────────────

function DashboardLoading() {
  return (
    <div className="mx-auto max-w-[1440px] px-6 py-6 space-y-6">
      {/* Header skeleton */}
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <div className="h-6 w-52 animate-pulse rounded-md bg-muted" />
          <div className="h-4 w-72 animate-pulse rounded-md bg-muted" />
        </div>
        <div className="h-8 w-32 animate-pulse rounded-md bg-muted" />
      </div>

      {/* Section skeletons */}
      {[1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="h-24 animate-pulse rounded-lg bg-muted" />
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// Error state
// ─────────────────────────────────────────────────────────────────────────

function DashboardError({
  onRetry,
  isRetrying,
}: {
  onRetry: () => void;
  isRetrying: boolean;
}) {
  return (
    <div className="mx-auto max-w-[1440px] px-6 py-12">
      <Card className="mx-auto flex max-w-md flex-col items-center gap-3 p-8 text-center">
        <div className="flex size-12 items-center justify-center rounded-full bg-danger-bg text-danger">
          <AlertCircle className="size-6" />
        </div>
        <div>
          <p className="text-lg font-semibold">Could not load dashboard</p>
          <p className="mt-1 text-sm text-foreground-muted">
            Check your connection and try again.
          </p>
        </div>
        <Button
          variant="outline"
          onClick={onRetry}
          disabled={isRetrying}
          size="sm"
        >
          <RefreshCw
            className={`mr-1.5 size-3.5 ${isRetrying ? "animate-spin" : ""}`}
          />
          {isRetrying ? "Retrying…" : "Retry"}
        </Button>
      </Card>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// Empty state — no farms accessible
// ─────────────────────────────────────────────────────────────────────────

function DashboardEmpty() {
  return (
    <div className="mx-auto max-w-[1440px] px-6 py-12">
      <Card className="mx-auto flex max-w-md flex-col items-center gap-3 p-8 text-center">
        <div className="flex size-16 items-center justify-center rounded-2xl bg-muted">
          <Warehouse className="size-8 text-foreground-muted" />
        </div>
        <div>
          <p className="text-lg font-semibold">No farms yet</p>
          <p className="mt-1 text-sm text-foreground-muted">
            Add a farm and a flock to start tracking operations.
          </p>
        </div>
      </Card>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// Partial-failure notice
// ─────────────────────────────────────────────────────────────────────────

const SECTION_LABELS: Record<PortfolioUnavailableSection, string> = {
  insights: "insights",
  health: "health alerts",
  inventory: "inventory",
  finance: "finance",
  records: "records",
  production: "production",
};

function PartialFailureNotice({
  unavailable,
  onRetry,
  isRetrying,
}: {
  unavailable: PortfolioUnavailableSection[];
  onRetry: () => void;
  isRetrying: boolean;
}) {
  const labels = unavailable.map((section) => SECTION_LABELS[section] ?? section);

  return (
    <Card className="flex flex-col gap-3 border-warning/25 bg-warning-bg/20 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-2.5">
        <AlertCircle className="mt-0.5 size-4 shrink-0 text-warning" />
        <div className="min-w-0">
          <p className="text-sm font-medium text-foreground">
            Some sections could not be loaded
          </p>
          <p className="mt-0.5 text-xs text-foreground-muted">
            Affected: {labels.join(", ")}. The rest of the dashboard is valid.
          </p>
        </div>
      </div>
      <Button
        variant="outline"
        size="sm"
        onClick={onRetry}
        disabled={isRetrying}
        className="shrink-0"
      >
        <RefreshCw
          className={`mr-1.5 size-3.5 ${isRetrying ? "animate-spin" : ""}`}
        />
        {isRetrying ? "Retrying…" : "Retry"}
      </Button>
    </Card>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// Header
// ─────────────────────────────────────────────────────────────────────────

function DashboardHeader({ data }: { data: PortfolioResponse }) {
  const scopedFarmName = data.scope.farmName;
  const isPortfolio = data.scope.kind === "portfolio";

  const farmCount = data.farms.length;
  const openFlocks = data.farms.reduce((sum, f) => sum + f.openFlocks, 0);
  const liveBirds = data.farms.reduce((sum, f) => sum + f.liveBirds, 0);

  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          {isPortfolio ? "Portfolio overview" : scopedFarmName ?? "Farm"}
        </h1>
        <p className="mt-1 text-sm text-foreground-muted">
          {isPortfolio
            ? `${farmCount} farm${farmCount === 1 ? "" : "s"} · ${openFlocks} open flock${openFlocks === 1 ? "" : "s"} · ${liveBirds.toLocaleString()} birds`
            : `${openFlocks} open flock${openFlocks === 1 ? "" : "s"} · ${liveBirds.toLocaleString()} birds`}
        </p>
      </div>

      <ScopeSelector
        farms={data.farms}
        currentFarmId={data.scope.farmId}
      />
    </header>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// Inner page — the actual composition, wrapped in Suspense
// ─────────────────────────────────────────────────────────────────────────

function PortfolioPageInner() {
  const searchParams = useSearchParams();
  const farmId = searchParams.get("farmId");

  const summaryQuery = useDashboard(farmId);
  const flockBreakdownQuery = useFlockBreakdown(farmId);

  // Partial-failure retry: retry both queries.
  const handleRetry = useMemo(() => {
    return () => {
      summaryQuery.refetch();
      if (farmId) flockBreakdownQuery.refetch();
    };
  }, [summaryQuery, flockBreakdownQuery, farmId]);

  // ── Loading ──────────────────────────────────────────────────────
  if (summaryQuery.isLoading) {
    return <DashboardLoading />;
  }

  // ── Error ────────────────────────────────────────────────────────
  if (summaryQuery.isError) {
    return (
      <DashboardError
        onRetry={handleRetry}
        isRetrying={summaryQuery.isFetching}
      />
    );
  }

  // ── Empty (farms.length === 0 at portfolio scope) ────────────────
  if (!summaryQuery.data) {
    return <DashboardEmpty />;
  }

  const data = summaryQuery.data;

  if (data.scope.kind === "portfolio" && data.farms.length === 0) {
    return <DashboardEmpty />;
  }

  // ── Populated ────────────────────────────────────────────────────
  return (
    <div className="mx-auto max-w-[1440px] space-y-6 px-6 py-6">
      <DashboardHeader data={data} />

      <KpiStrip data={data} />

      <NeedsActionHero data={data} />

      <DataGapsPanel data={data} />

      {/* Farms grid at portfolio scope; flock breakdown at farm scope */}
      {data.scope.kind === "portfolio" ? (
        <FarmsGrid data={data} />
      ) : (
        <FlockBreakdownPlaceholder
          farmName={data.scope.farmName}
          isLoading={flockBreakdownQuery.isLoading}
          isError={flockBreakdownQuery.isError}
          onRetry={() => flockBreakdownQuery.refetch()}
          rowCount={flockBreakdownQuery.data?.flocks.length}
        />
      )}

      <ProductionPanel data={data.production} />

      <FinancialExposure money={data.money} />

      {data.unavailable.length > 0 && (
        <PartialFailureNotice
          unavailable={data.unavailable}
          onRetry={handleRetry}
          isRetrying={summaryQuery.isFetching}
        />
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// Flock breakdown placeholder
//
// The real FlockBreakdown component is a separate deliverable. This
// placeholder renders a card that acknowledges the state without
// pretending to be the real thing. When FlockBreakdown ships, replace
// this component with the real one.
// ─────────────────────────────────────────────────────────────────────────

function FlockBreakdownPlaceholder({
  farmName,
  isLoading,
  isError,
  onRetry,
  rowCount,
}: {
  farmName: string | null;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  rowCount: number | undefined;
}) {
  return (
    <section aria-labelledby="flocks-heading">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2
          id="flocks-heading"
          className="text-[11px] font-semibold uppercase tracking-[0.08em] text-foreground-subtle"
        >
          Flocks · {farmName ?? "Farm"}
        </h2>
        {rowCount !== undefined && (
          <span className="text-xs text-foreground-muted">
            {rowCount} flock{rowCount === 1 ? "" : "s"}
          </span>
        )}
      </div>

      <Card className="p-5">
        {isLoading && (
          <p className="text-sm text-foreground-muted">Loading flocks…</p>
        )}
        {isError && (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-foreground-muted">
              Could not load flock details.
            </p>
            <Button variant="outline" size="sm" onClick={onRetry}>
              Retry
            </Button>
          </div>
        )}
        {!isLoading && !isError && rowCount !== undefined && (
          <p className="text-sm text-foreground-muted">
            {rowCount === 0
              ? "No open flocks on this farm."
              : `${rowCount} flock${rowCount === 1 ? "" : "s"} — full breakdown coming soon.`}
          </p>
        )}
      </Card>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// Outer page — wraps inner in Suspense
// ─────────────────────────────────────────────────────────────────────────

export function PortfolioPage() {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <PortfolioPageInner />
    </Suspense>
  );
}