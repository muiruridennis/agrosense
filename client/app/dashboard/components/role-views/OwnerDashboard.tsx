"use client";

import { AlertCircle, Warehouse } from "lucide-react";
import Link from "next/link";

import { useScope } from "@/lib/hooks/useScope";
import { usePortfolioSummary } from "@/lib/hooks/scoped/usePortfolioSummary";
import { usePortfolioFarm } from "@/lib/hooks/scoped/usePortfolioFarm";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

import { PortfolioSkeleton } from "../portfolio/skeleton";
import { PortfolioView } from "../portfolio/portfolio-view";

export function OwnerDashboard() {
  const { scope, farmId } = useScope();
  const isPortfolio = scope.type === "all";

  const portfolioQuery = usePortfolioSummary();
  const farmQuery = usePortfolioFarm(isPortfolio ? undefined : farmId);
  const active = isPortfolio ? portfolioQuery : farmQuery;

  if (active.isLoading) return <PortfolioSkeleton />;

  if (active.isError) {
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
            onClick={() => active.refetch()}
            disabled={active.isFetching}
          >
            {active.isFetching ? "Retrying…" : "Retry"}
          </Button>
        </Card>
      </div>
    );
  }

  if (isPortfolio) {
    const data = portfolioQuery.data;
    if (!data) return <EmptyState />;
    return (
      <div className="mx-auto max-w-[1440px] px-6 py-6">
        <PortfolioView
          data={data}
          onRefresh={() => portfolioQuery.refetch()}
          isRefreshing={portfolioQuery.isFetching}
        />
      </div>
    );
  }

  // Farm scope — unchanged; plug your existing farm dashboard components here.
  const farm = farmQuery.data;
  if (!farm) return <EmptyState />;

  return (
    <div className="mx-auto max-w-[1440px] px-6 py-6">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">
          {farm.farmName}
        </h1>
        <p className="mt-1 text-sm text-foreground-muted">
          {farm.flocks.active} active flocks ·{" "}
          {farm.birds.current.toLocaleString()} birds
        </p>
      </header>
      <Card className="p-6 text-sm text-foreground-muted">
        Farm-scoped view unchanged — plug in your existing farm dashboard.
      </Card>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-[1440px] items-center justify-center px-6">
      <div className="text-center">
        <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-muted">
          <Warehouse className="size-8 text-foreground-muted" />
        </div>
        <h2 className="mt-4 text-lg font-semibold">No farm data available</h2>
        <p className="mt-1 text-sm text-foreground-muted">
          Add a farm and flock to start seeing your operation here.
        </p>
        <Link href="/dashboard/farms/new" className="mt-4 inline-block">
          <Button variant="outline" size="sm">
            Add farm
          </Button>
        </Link>
      </div>
    </div>
  );
}

export default OwnerDashboard;